"use node";

// bcrypt runs here, in the Node runtime, because it is roughly 30x slower in
// the default Convex runtime (cost-12 hashes took 10-15s there, against
// ~0.4s in Node). Callers are actions in auth.ts, admin.ts and
// studentDashboard.ts that reach these through ctx.runAction.

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { hashPassword, verifyPasswordAndMaybeUpgrade } from "./passwords";

export const hash = internalAction({
  args: { password: v.string() },
  returns: v.string(),
  handler: async (_ctx, { password }) => hashPassword(password),
});

export const verify = internalAction({
  args: {
    password: v.string(),
    currentHash: v.string(),
    legacy: v.union(v.literal("tutorSalted"), v.literal("studentPlain")),
  },
  returns: v.object({ valid: v.boolean(), newHash: v.optional(v.string()) }),
  handler: async (_ctx, { password, currentHash, legacy }) =>
    await verifyPasswordAndMaybeUpgrade(password, currentHash, legacy),
});
