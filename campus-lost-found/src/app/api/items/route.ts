import { ok, withApi } from "@/lib/api";
import { createItem, searchItems } from "@/lib/services/items";
import { itemInputSchema, searchSchema } from "@/lib/validation";

export const GET = withApi(async (req) => {
  const url = new URL(req.url);
  const raw = Object.fromEntries(
    [...url.searchParams.entries()].filter(([, v]) => v !== ""),
  );
  const params = searchSchema.parse(raw);
  return ok(await searchItems(params));
});

export const POST = withApi(async (req, { user }) => {
  const form = await req.formData();
  const fields = Object.fromEntries(
    [...form.entries()].filter((e): e is [string, string] => typeof e[1] === "string"),
  );
  const input = itemInputSchema.parse(fields);
  const files = form.getAll("photos").filter((v): v is File => v instanceof File && v.size > 0);
  const item = await createItem(user, input, files);
  return ok(item, 201);
});
