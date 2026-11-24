import { ok, parseId, readJson, withApi } from "@/lib/api";
import { getItemDetail, updateItem } from "@/lib/services/items";
import { itemUpdateSchema } from "@/lib/validation";

type Params = { id: string };

export const GET = withApi<Params>(async (_req, { user, params }) => {
  return ok(await getItemDetail(user, parseId(params.id)));
});

export const PATCH = withApi<Params>(
  async (req, { user, params }) => {
    const patch = itemUpdateSchema.parse(await readJson(req));
    return ok(await updateItem(user, parseId(params.id), patch));
  },
  { roles: ["STAFF", "ADMIN"] },
);
