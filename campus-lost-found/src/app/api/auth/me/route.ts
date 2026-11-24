import { ok, withApi } from "@/lib/api";

export const GET = withApi(async (_req, { user }) => ok(user));
