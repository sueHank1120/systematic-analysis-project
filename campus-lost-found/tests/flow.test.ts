import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { authenticate, registerUser } from "@/lib/services/auth";
import { createClaim, listMyClaims, reviewClaim } from "@/lib/services/claims";
import { completeHandover, listHandovers } from "@/lib/services/handovers";
import {
  createItem,
  getItemDetail,
  reviewItem,
  searchItems,
  updateItem,
  type Actor,
} from "@/lib/services/items";
import { buildReport, overviewStats } from "@/lib/services/reports";
import { updateUser } from "@/lib/services/users";
import { searchSchema } from "@/lib/validation";

let categoryId = 0;
let locationId = 0;
let admin: Actor, staff: Actor, finder: Actor, claimant: Actor, rival: Actor;

const today = () => new Date().toISOString().slice(0, 10);

async function mkUser(account: string, role: Actor["role"]): Promise<Actor> {
  const u = await prisma.user.create({
    data: { account, name: account, email: `${account}@t.test`, passwordHash: "x", role },
  });
  return { id: u.id, role };
}

async function expectHttp(p: Promise<unknown>, status: number, text?: string) {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(HttpError);
    expect((e as HttpError).status).toBe(status);
    if (text) expect((e as HttpError).message).toContain(text);
    return;
  }
  throw new Error(`預期丟出 HTTP ${status}，但沒有丟出錯誤`);
}

const foundInput = (name: string) => ({
  itemType: "FOUND" as const,
  name,
  categoryId,
  locationId,
  date: today(),
  description: `${name}，在圖書館三樓拾獲`,
  secretFeature: "內有一張學生證",
});

beforeAll(async () => {
  categoryId = (await prisma.category.create({ data: { name: "測試分類" } })).id;
  locationId = (await prisma.location.create({ data: { name: "測試地點" } })).id;
  admin = await mkUser("t_admin", "ADMIN");
  staff = await mkUser("t_staff", "STAFF");
  finder = await mkUser("t_finder", "USER");
  claimant = await mkUser("t_claimant", "USER");
  rival = await mkUser("t_rival", "USER");
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("帳號", () => {
  it("註冊後可登入，重複帳號或信箱會被擋下，停用後不能登入", async () => {
    const input = {
      account: "reg001", password: "Passw0rd1", confirmPassword: "Passw0rd1",
      name: "新同學", email: "reg001@t.test", phone: undefined,
    };
    const u = await registerUser(input);
    expect(u.role).toBe("USER");

    expect(await authenticate("reg001", "Passw0rd1")).not.toBeNull();
    expect(await authenticate("reg001", "wrong-password")).toBeNull();
    expect(await authenticate("nobody", "Passw0rd1")).toBeNull();

    await expectHttp(registerUser(input), 409, "學校帳號");
    await expectHttp(registerUser({ ...input, account: "reg002" }), 409, "電子郵件");

    await updateUser(admin, u.id, { isActive: false });
    expect(await authenticate("reg001", "Passw0rd1")).toBeNull();
  });

  it("只有管理員能改角色，且不能改自己", async () => {
    await expectHttp(updateUser(staff, finder.id, { role: "ADMIN" }), 403);
    await expectHttp(updateUser(admin, admin.id, { role: "USER" }), 400);
  });
});

describe("拾獲物登記與審核", () => {
  it("一般使用者登記的拾獲物要先審核，審核前搜尋不到、他人看不到詳情", async () => {
    const item = await createItem(finder, foundInput("審核流程皮夾"), []);
    expect(item.status).toBe("PENDING_REVIEW");

    const search = await searchItems(searchSchema.parse({ q: "審核流程皮夾" }));
    expect(search.total).toBe(0);

    await expectHttp(getItemDetail(claimant, item.id), 404);
    expect((await getItemDetail(finder, item.id)).status).toBe("PENDING_REVIEW");

    await expectHttp(reviewItem(staff, item.id, "APPROVE"), 403);
    await reviewItem(admin, item.id, "APPROVE");
    await expectHttp(reviewItem(admin, item.id, "APPROVE"), 409);

    const after = await searchItems(searchSchema.parse({ q: "審核流程皮夾" }));
    expect(after.total).toBe(1);
  });

  it("服務台登記的拾獲物直接公開；遺失物也直接公開", async () => {
    expect((await createItem(staff, foundInput("服務台直接公開傘"), [])).status).toBe("OPEN");
    const lost = await createItem(finder, { ...foundInput("遺失的書"), itemType: "LOST" }, []);
    expect(lost.status).toBe("OPEN");
  });

  it("拒絕後物品結案，不會公開", async () => {
    const item = await createItem(finder, foundInput("被拒絕的物品"), []);
    await reviewItem(admin, item.id, "REJECT", "資料不完整");
    const detail = await getItemDetail(finder, item.id);
    expect(detail.status).toBe("CLOSED");
    expect(detail.reviewNote).toBe("資料不完整");
  });

  it("隱藏特徵與存放位置只給服務台與管理員", async () => {
    const item = await createItem(staff, foundInput("隱藏特徵測試"), []);
    await updateItem(staff, item.id, { storageLocation: "A 櫃" });
    const asUser = await getItemDetail(claimant, item.id);
    expect(asUser.secretFeature).toBeUndefined();
    expect(asUser.storageLocation).toBeUndefined();
    const asStaff = await getItemDetail(staff, item.id);
    expect(asStaff.secretFeature).toBe("內有一張學生證");
    expect(asStaff.storageLocation).toBe("A 櫃");
  });

  it("搜尋：關鍵字、分類、日期範圍", async () => {
    await createItem(staff, foundInput("搜尋用藍色水壺"), []);
    expect((await searchItems(searchSchema.parse({ q: "藍色水壺" }))).total).toBe(1);
    expect((await searchItems(searchSchema.parse({ q: "藍色水壺", category: categoryId }))).total).toBe(1);
    expect((await searchItems(searchSchema.parse({ q: "藍色水壺", category: categoryId + 999 }))).total).toBe(0);
    expect((await searchItems(searchSchema.parse({ q: "藍色水壺", from: "2000-01-01", to: "2000-12-31" }))).total).toBe(0);
    await expectHttp(searchItems(searchSchema.parse({ from: "2026-05-01", to: "2026-04-01" })), 400, "不可晚於");
  });
});

describe("認領、審核與交接", () => {
  let itemId = 0;
  let claimA = 0;
  let claimB = 0;

  it("提出申請：不能認領自己的、遺失物或已有待審核申請的物品", async () => {
    const item = await createItem(staff, foundInput("認領流程手機"), []);
    itemId = item.id;
    const base = { itemId, description: "深藍色手機殼，鎖定畫面是柴犬", contactInfo: "0922-111-222" };

    await expectHttp(createClaim(staff, base), 403, "自己登記");

    const lost = await createItem(finder, { ...foundInput("遺失物"), itemType: "LOST" }, []);
    await expectHttp(createClaim(claimant, { ...base, itemId: lost.id }), 400);

    claimA = (await createClaim(claimant, base)).id;
    await expectHttp(createClaim(claimant, base), 409, "已經對這件物品提出申請");
    claimB = (await createClaim(rival, { ...base, description: "我的手機是黑色的，今天下午掉的" })).id;
  });

  it("只有管理員能審核；拒絕需要理由由 schema 檢查，服務層不能審核自己的申請", async () => {
    await expectHttp(reviewClaim(staff, claimA, "APPROVE"), 403);
    const selfAdmin = await mkUser("t_admin2", "ADMIN");
    const own = await createClaim(selfAdmin, {
      itemId, description: "管理員自己也想認領這件物品", contactInfo: "a@t.test",
    });
    await expectHttp(reviewClaim(selfAdmin, own.id, "APPROVE"), 403, "自己");
    await reviewClaim(admin, own.id, "REJECT", "測試用");
  });

  it("通過一筆申請：物品變待領取、其他待審核申請自動退回、產生待交接紀錄", async () => {
    await reviewClaim(admin, claimA, "APPROVE", "特徵相符");

    const item = await prisma.item.findUniqueOrThrow({ where: { id: itemId } });
    expect(item.status).toBe("READY_FOR_PICKUP");

    const other = await prisma.claim.findUniqueOrThrow({ where: { id: claimB } });
    expect(other.status).toBe("REJECTED");
    expect(other.reviewNote).toContain("其他申請通過");

    const handovers = await listHandovers("PENDING");
    const h = handovers.find((x) => x.itemId === itemId);
    expect(h?.receiverId).toBe(claimant.id);
    expect(h?.staffId).toBeNull();

    await expectHttp(reviewClaim(admin, claimA, "APPROVE"), 409, "已經審核過");
    await expectHttp(createClaim(rival, { itemId, description: "我還是想要認領這個", contactInfo: "b@t.test" }), 409);
  });

  it("交接：只有服務台能完成，完成後物品變已領取，不能重複交接", async () => {
    const h = (await listHandovers("PENDING")).find((x) => x.itemId === itemId)!;
    await expectHttp(completeHandover(claimant, h.id), 403);
    await completeHandover(staff, h.id);

    const done = await prisma.itemHandover.findUniqueOrThrow({ where: { id: h.id } });
    expect(done.status).toBe("COMPLETED");
    expect(done.staffId).toBe(staff.id);
    expect(done.handoverDate).not.toBeNull();
    expect((await prisma.item.findUniqueOrThrow({ where: { id: itemId } })).status).toBe("RETURNED");

    await expectHttp(completeHandover(staff, h.id), 409);

    const mine = await listMyClaims(claimant);
    expect(mine[0].handover?.status).toBe("COMPLETED");
  });

  it("結案時，待審核的申請會自動退回", async () => {
    const item = await createItem(staff, foundInput("結案測試包包"), []);
    const c = await createClaim(claimant, {
      itemId: item.id, description: "黑色後背包，側邊有水壺袋", contactInfo: "c@t.test",
    });
    await expectHttp(updateItem(staff, item.id, { status: "CLOSED" }), 403);
    await updateItem(admin, item.id, { status: "CLOSED" });
    expect((await prisma.claim.findUniqueOrThrow({ where: { id: c.id } })).status).toBe("REJECTED");
  });
});

describe("報表", () => {
  it("三種報表有正確欄位，統計與資料一致", async () => {
    const found = await buildReport("found-items");
    expect(found.columns).toEqual(["物品編號", "物品名稱", "物品分類", "拾獲日期", "拾獲地點", "物品狀態"]);
    expect(found.rows.length).toBeGreaterThan(0);

    const claims = await buildReport("claims");
    expect(claims.columns).toEqual(["申請編號", "申請人", "物品名稱", "申請日期", "審核結果"]);
    expect(claims.rows.length).toBe(await prisma.claim.count());

    const unclaimed = await buildReport("unclaimed");
    expect(unclaimed.columns).toEqual(["物品編號", "物品名稱", "拾獲日期", "存放位置", "目前狀態"]);
    const openCount = await prisma.item.count({
      where: { itemType: "FOUND", status: { in: ["OPEN", "READY_FOR_PICKUP"] } },
    });
    expect(unclaimed.rows.length).toBe(openCount);

    const stats = await overviewStats();
    expect(stats.returned).toBe(1);
    expect(stats.byCategory.reduce((n, c) => n + c.count, 0)).toBe(stats.foundTotal);
  });

  it("日期範圍錯誤會被拒絕", async () => {
    await expectHttp(buildReport("claims", { from: "2026-05-01", to: "2026-04-01" }), 400);
    await expectHttp(buildReport("claims", { from: "亂寫" }), 400);
  });
});
