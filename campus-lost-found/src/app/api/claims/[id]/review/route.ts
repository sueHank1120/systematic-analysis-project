import { ok, parseId, readJson, withApi } from "@/lib/api";
import { reviewClaim } from "@/lib/services/claims";
import { reviewDecisionSchema } from "@/lib/validation";

export const POST = withApi<{ id: string }>(
  async (req, { user, params }) => {
    const { decision, note } = reviewDecisionSchema.parse(await readJson(req));
    return ok(await reviewClaim(user, parseId(params.id), decision, note));
  },
  { roles: ["ADMIN"] },
);
