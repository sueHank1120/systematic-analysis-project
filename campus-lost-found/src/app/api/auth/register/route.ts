import { ok, readJson, withApi } from "@/lib/api";
import { registerUser } from "@/lib/services/auth";
import { startSession } from "@/lib/session";
import { registerSchema } from "@/lib/validation";

export const POST = withApi(
  async (req) => {
    const input = registerSchema.parse(await readJson(req));
    const user = await registerUser(input);
    await startSession(user.id);
    return ok({ id: user.id, name: user.name, role: user.role }, 201);
  },
  { public: true },
);
