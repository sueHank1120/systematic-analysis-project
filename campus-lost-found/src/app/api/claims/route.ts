import { ok, readJson, withApi } from "@/lib/api";
import { createClaim, listMyClaims } from "@/lib/services/claims";
import { claimInputSchema } from "@/lib/validation";

export const GET = withApi(async (_req, { user }) => ok(await listMyClaims(user)));

export const POST = withApi(async (req, { user }) => {
  const input = claimInputSchema.parse(await readJson(req));
  return ok(await createClaim(user, input), 201);
});
