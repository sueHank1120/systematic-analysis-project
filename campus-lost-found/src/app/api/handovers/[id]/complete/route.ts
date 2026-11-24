import { ok, parseId, withApi } from "@/lib/api";
import { completeHandover } from "@/lib/services/handovers";

export const POST = withApi<{ id: string }>(
  async (_req, { user, params }) => ok(await completeHandover(user, parseId(params.id))),
  { roles: ["STAFF", "ADMIN"] },
);
