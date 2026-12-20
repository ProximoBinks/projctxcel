import { afterEach, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "../convex/schema";
import { hashPassword } from "../convex/passwords";
import { verifyAuthToken } from "../lib/auth";

vi.mock("server-only", () => ({}));
afterEach(() => vi.unstubAllEnvs());

it("checks an existing bcrypt account via actions and issues a session only on success", async () => {
  vi.stubEnv("CONVEX_SERVER_SECRET", "test-server-secret");
  vi.stubEnv("AUTH_JWT_SECRET", "test-only-session-signing-secret");
  const t = convexTest(schema, import.meta.glob("../convex/**/*.{ts,js}"));
  vi.doMock("../lib/convexServer", () => ({ convex: t }));
  const { POST } = await import("../app/api/auth/login/route");
  const password = "test account password";
  const id = await t.run(ctx => ctx.db.insert("tutorAccounts", {
    email: "admin@example.com", name: "Admin", roles: ["admin", "tutor"],
    active: true, hourlyRate: 0, passwordHash: hashPassword(password),
  }));
  const login = (role: string, password: string) => POST(new Request("https://example.com/api/auth/login", {
    method: "POST", body: JSON.stringify({ email: "Admin@Example.com", role, password }),
  }));

  for (const role of ["admin", "tutor"]) {
    const rejected = await login(role, "incorrect");
    expect(rejected.status).toBe(401);
    expect(await rejected.json()).toEqual({ error: "Invalid email or password" });
    expect(rejected.headers.has("set-cookie")).toBe(false);
  }
  const accepted = await login("admin", password);
  expect(accepted.status).toBe(200);
  const token = accepted.headers.get("set-cookie")?.match(/^auth_token=([^;]+)/)?.[1];
  expect(token).toBeTruthy();
  expect(await verifyAuthToken(token!)).toMatchObject({ type: "admin", id });
});
