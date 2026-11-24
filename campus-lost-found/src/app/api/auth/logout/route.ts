import { ok, withApi } from "@/lib/api";
import { endSession } from "@/lib/session";

export const POST = withApi(
  async () => {
    await endSession();
    return ok({ loggedOut: true });
  },
  { public: true },
);
