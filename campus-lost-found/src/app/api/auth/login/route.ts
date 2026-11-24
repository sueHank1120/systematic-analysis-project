import {
  assertLoginAllowed,
  clearLoginFailures,
  ok,
  readJson,
  recordLoginFailure,
  withApi,
} from "@/lib/api";
import { HttpError } from "@/lib/errors";
import { authenticate } from "@/lib/services/auth";
import { startSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";

export const POST = withApi(
  async (req) => {
    const { account, password } = loginSchema.parse(await readJson(req));
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const key = `${ip}|${account.toLowerCase()}`;

    assertLoginAllowed(key);
    const user = await authenticate(account, password);
    if (!user) {
      recordLoginFailure(key);
      throw new HttpError(401, "學校帳號或密碼不正確");
    }
    clearLoginFailures(key);
    await startSession(user.id);
    return ok({ id: user.id, name: user.name, role: user.role });
  },
  { public: true },
);
