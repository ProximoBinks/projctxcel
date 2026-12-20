import { action, internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { v, type Infer } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import { normalizeEmail } from "./passwords";
import { assertServerSecret } from "./serverOnly";
import { requireAdmin } from "./identity";
import { requiredText, validCents, validEmail, validPassword } from "./adminValidation";

// Authorize via the verified ctx.auth identity. The adminId arg is retained for
// backward compatibility with existing callers but is no longer trusted.
async function assertAdmin(ctx: any, _adminId: Id<"tutorAccounts">) {
  await requireAdmin(ctx);
}

// Tutor/admin authentication.
//
// bcrypt verification (cost 12, pure JS) takes longer than the 1s limit on
// Convex mutations, so login runs as an action: read the account in a query,
// verify the password in the Node runtime (passwordHashing.ts), then write any legacy-hash upgrade in a mutation.
const loginResult = v.union(
  v.object({
    success: v.literal(true),
    id: v.id("tutorAccounts"),
    name: v.string(),
    email: v.string(),
    roles: v.array(v.string()),
  }),
  v.object({
    success: v.literal(false),
    error: v.string(),
  })
);

type LoginResult = Infer<typeof loginResult>;

export const getTutorAccountForLogin = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    return await ctx.db
      .query("tutorAccounts")
      .withIndex("by_email", (q) => q.eq("email", normalizeEmail(email)))
      .unique();
  },
});

export const upgradeTutorPasswordHash = internalMutation({
  args: { accountId: v.id("tutorAccounts"), oldHash: v.string(), newHash: v.string() },
  returns: v.null(),
  handler: async (ctx, { accountId, oldHash, newHash }) => {
    const account = await ctx.db.get(accountId);
    // Skip if the password changed between the read and this write.
    if (account && account.passwordHash === oldHash) {
      await ctx.db.patch(accountId, { passwordHash: newHash });
    }
    return null;
  },
});

async function verifyTutorLogin(
  ctx: ActionCtx,
  email: string,
  password: string,
  requireAdminRole: boolean
): Promise<LoginResult> {
  const account: Doc<"tutorAccounts"> | null = await ctx.runQuery(internal.auth.getTutorAccountForLogin, { email });
  if (!account || (requireAdminRole && !account.roles?.includes("admin"))) {
    return { success: false as const, error: "Invalid email or password" };
  }
  if (!account.active) {
    return { success: false as const, error: "Account is inactive" };
  }

  const { valid, newHash } = await ctx.runAction(internal.passwordHashing.verify, {
    password: password,
    currentHash: account.passwordHash,
    legacy: "tutorSalted",
  });
  if (!valid) {
    return { success: false as const, error: "Invalid email or password" };
  }
  if (newHash) {
    await ctx.runMutation(internal.auth.upgradeTutorPasswordHash, {
      accountId: account._id,
      oldHash: account.passwordHash,
      newHash,
    });
  }

  return {
    success: true as const,
    id: account._id,
    name: account.name,
    email: account.email,
    roles: account.roles ?? ["tutor"],
  };
}

export const loginTutor = action({
  args: {
    email: v.string(),
    password: v.string(),
    serverSecret: v.string(),
  },
  returns: loginResult,
  handler: async (ctx, { email, password, serverSecret }): Promise<LoginResult> => {
    assertServerSecret(serverSecret);
    return await verifyTutorLogin(ctx, email, password, false);
  },
});

export const loginAdmin = action({
  args: {
    email: v.string(),
    password: v.string(),
    serverSecret: v.string(),
  },
  returns: loginResult,
  handler: async (ctx, { email, password, serverSecret }): Promise<LoginResult> => {
    assertServerSecret(serverSecret);
    return await verifyTutorLogin(ctx, email, password, true);
  },
});

// Create tutor account (verified admin or trusted signup server).
//
// bcrypt hashing takes longer than the 1s Convex mutation limit, so every
// function that sets a password is an action: it hashes here, then hands the
// hash to an internal mutation that does the database work.
const createTutorAccountResult = v.union(
  v.object({ success: v.literal(true), tutorId: v.id("tutorAccounts") }),
  v.object({ success: v.literal(false), error: v.string() })
);

export const createTutorAccount = action({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
    tutorSlug: v.optional(v.string()),
    hourlyRate: v.number(),
    adminId: v.optional(v.id("tutorAccounts")),
    serverSecret: v.optional(v.string()),
  },
  returns: createTutorAccountResult,
  handler: async (ctx, { password, ...rest }): Promise<Infer<typeof createTutorAccountResult>> => {
    if (rest.serverSecret !== undefined && !rest.adminId) assertServerSecret(rest.serverSecret);
    if (rest.adminId) validPassword(password);
    const passwordHash = await ctx.runAction(internal.passwordHashing.hash, { password });
    return await ctx.runMutation(internal.auth.insertTutorAccount, { ...rest, passwordHash });
  },
});

export const insertTutorAccount = internalMutation({
  args: {
    email: v.string(),
    passwordHash: v.string(),
    name: v.string(),
    tutorSlug: v.optional(v.string()),
    hourlyRate: v.number(),
    // Authorize via EITHER an admin caller (admin dashboard) OR the shared
    // server secret (the gated public tutor-signup API route).
    adminId: v.optional(v.id("tutorAccounts")),
    serverSecret: v.optional(v.string()),
  },
  returns: v.union(
    v.object({ success: v.literal(true), tutorId: v.id("tutorAccounts") }),
    v.object({ success: v.literal(false), error: v.string() })
  ),
  handler: async (ctx, { email, passwordHash, name, tutorSlug, hourlyRate, adminId, serverSecret }) => {
    if (adminId) {
      await assertAdmin(ctx, adminId);
    } else if (serverSecret !== undefined) {
      assertServerSecret(serverSecret);
    } else {
      throw new Error("Unauthorized");
    }

    const existing = await ctx.db
      .query("tutorAccounts")
      .withIndex("by_email", (q) => q.eq("email", normalizeEmail(email)))
      .unique();

    if (existing) {
      return { success: false as const, error: "Email already exists" };
    }

    email = validEmail(email);
    name = requiredText(name, "Name");
    validCents(hourlyRate);

    const tutorId = await ctx.db.insert("tutorAccounts", {
      email: normalizeEmail(email),
      passwordHash,
      name,
      tutorSlug,
      hourlyRate,
      active: true,
      roles: ["tutor"],
    });

    return { success: true as const, tutorId };
  },
});

// Internal helper for creating tutor accounts with a pre-hashed password
export const createTutorAccountWithHash = internalMutation({
  args: {
    email: v.string(),
    passwordHash: v.string(),
    name: v.string(),
    tutorSlug: v.optional(v.string()),
    hourlyRate: v.number(),
  },
  returns: v.union(
    v.object({ success: v.literal(true), tutorId: v.id("tutorAccounts") }),
    v.object({ success: v.literal(false), error: v.string() })
  ),
  handler: async (ctx, { email, passwordHash, name, tutorSlug, hourlyRate }) => {
    const normalizedEmail = normalizeEmail(email);
    const existing = await ctx.db
      .query("tutorAccounts")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .unique();

    if (existing) {
      return { success: false as const, error: "Email already exists" };
    }

    const tutorId = await ctx.db.insert("tutorAccounts", {
      email: normalizedEmail,
      passwordHash,
      name,
      tutorSlug,
      hourlyRate,
      active: true,
      roles: ["tutor"],
    });

    return { success: true as const, tutorId };
  },
});

// Create admin account.
// Internal-only: invoke from a seed/migration or `npx convex run`, never from a
// client. (Previously this was a public mutation that would mint a full admin
// to anyone who called it.)
export const createAdminAccount = internalAction({
  args: {
    email: v.string(),
    password: v.string(),
    name: v.string(),
  },
  returns: v.union(
    v.object({ success: v.literal(true), adminId: v.id("tutorAccounts") }),
    v.object({ success: v.literal(false), error: v.string() })
  ),
  handler: async (ctx, { password, ...rest }): Promise<
    { success: true; adminId: Id<"tutorAccounts"> } | { success: false; error: string }
  > => {
    return await ctx.runMutation(internal.auth.insertAdminAccount, {
      ...rest,
      passwordHash: await ctx.runAction(internal.passwordHashing.hash, { password }),
    });
  },
});

export const insertAdminAccount = internalMutation({
  args: {
    email: v.string(),
    passwordHash: v.string(),
    name: v.string(),
  },
  returns: v.union(
    v.object({ success: v.literal(true), adminId: v.id("tutorAccounts") }),
    v.object({ success: v.literal(false), error: v.string() })
  ),
  handler: async (ctx, { email, passwordHash, name }) => {
    const existing = await ctx.db
      .query("tutorAccounts")
      .withIndex("by_email", (q) => q.eq("email", normalizeEmail(email)))
      .unique();

    if (existing) {
      return { success: false as const, error: "Email already exists" };
    }

    const adminId = await ctx.db.insert("tutorAccounts", {
      email: normalizeEmail(email),
      passwordHash,
      name,
      hourlyRate: 0,
      active: true,
      roles: ["tutor", "admin"],
    });

    return { success: true as const, adminId };
  },
});

// --- Tutor Password Reset ---

export const createTutorPasswordResetToken = mutation({
  args: { email: v.string(), tokenHash: v.string(), serverSecret: v.string() },
  returns: v.object({ created: v.boolean(), name: v.optional(v.string()) }),
  handler: async (ctx, { email, tokenHash, serverSecret }) => {
    assertServerSecret(serverSecret);
    const normalizedEmail = email.toLowerCase().trim();

    const account = await ctx.db
      .query("tutorAccounts")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .first();

    if (!account || !account.active) {
      return { created: false };
    }

    await ctx.db.insert("passwordResetTokens", {
      email: normalizedEmail,
      tokenHash,
      expiresAt: Date.now() + 2 * 60 * 60 * 1000,
      used: false,
    });

    return { created: true, name: account.name };
  },
});

const resetResult = v.object({ success: v.boolean(), error: v.optional(v.string()) });

export const resetTutorPassword = action({
  args: { tokenHash: v.string(), newPassword: v.string(), serverSecret: v.string() },
  returns: resetResult,
  handler: async (ctx, { tokenHash, newPassword, serverSecret }): Promise<Infer<typeof resetResult>> => {
    assertServerSecret(serverSecret);
    return await ctx.runMutation(internal.auth.applyTutorPasswordReset, {
      tokenHash,
      passwordHash: await ctx.runAction(internal.passwordHashing.hash, { password: newPassword }),
    });
  },
});

export const applyTutorPasswordReset = internalMutation({
  args: { tokenHash: v.string(), passwordHash: v.string() },
  returns: resetResult,
  handler: async (ctx, { tokenHash, passwordHash }) => {
    const token = await ctx.db
      .query("passwordResetTokens")
      .withIndex("by_tokenHash", (q) => q.eq("tokenHash", tokenHash))
      .first();

    if (!token) {
      return { success: false, error: "Invalid or expired reset link." };
    }
    if (token.used) {
      return { success: false, error: "This reset link has already been used." };
    }
    if (token.expiresAt < Date.now()) {
      return { success: false, error: "This reset link has expired. Please request a new one." };
    }

    const account = await ctx.db
      .query("tutorAccounts")
      .withIndex("by_email", (q) => q.eq("email", token.email))
      .first();

    if (!account) {
      return { success: false, error: "Account not found." };
    }

    await ctx.db.patch(account._id, { passwordHash });
    await ctx.db.patch(token._id, { used: true });

    return { success: true };
  },
});

// Get tutor by ID (for session validation). Internal-only — not client-callable.
export const getTutorAccount = internalQuery({
  args: { tutorId: v.id("tutorAccounts") },
  returns: v.union(
    v.object({
      _id: v.id("tutorAccounts"),
      email: v.string(),
      name: v.string(),
      tutorSlug: v.optional(v.string()),
      hourlyRate: v.number(),
      active: v.boolean(),
    }),
    v.null()
  ),
  handler: async (ctx, { tutorId }) => {
    const tutor = await ctx.db.get(tutorId);
    if (!tutor) return null;
    return {
      _id: tutor._id,
      email: tutor.email,
      name: tutor.name,
      tutorSlug: tutor.tutorSlug,
      hourlyRate: tutor.hourlyRate,
      active: tutor.active,
    };
  },
});

// Used by actions so revoked admin sessions cannot continue external operations.
export const validateAdminAccess = internalQuery({
  args: {},
  returns: v.id("tutorAccounts"),
  handler: async (ctx): Promise<Id<"tutorAccounts">> => requireAdmin(ctx),
});
