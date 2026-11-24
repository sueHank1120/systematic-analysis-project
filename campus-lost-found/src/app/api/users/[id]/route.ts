import { ok, parseId, readJson, withApi } from "@/lib/api";
import { updateUser } from "@/lib/services/users";
import { userUpdateSchema } from "@/lib/validation";

export const PATCH = withApi<{ id: string }>(
  async (req, { user, params }) => {
    const patch = userUpdateSchema.parse(await readJson(req));
    return ok(await updateUser(user, parseId(params.id), patch));
  },
  { roles: ["ADMIN"] },
);
