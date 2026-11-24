import { ok, withApi } from "@/lib/api";
import { listMeta } from "@/lib/services/items";

export const GET = withApi(async () => ok(await listMeta()));
