import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Campus1234";

const CATEGORIES = ["錢包與證件", "手機與電子產品", "書包與文具", "雨傘與生活用品", "其他物品"];

const LOCATIONS: [string, string][] = [
  ["圖書館", "一至五樓閱覽區與自習室"],
  ["學生餐廳", "一樓美食街與二樓用餐區"],
  ["第一教學大樓", "一般教室與階梯教室"],
  ["第二教學大樓", "電腦教室與實驗室"],
  ["體育館", "球場、健身房與更衣室"],
  ["行政大樓", "各處室與服務台"],
  ["學生宿舍區", "男女生宿舍與交誼廳"],
  ["校門口", "警衛室與公車站"],
  ["操場", "田徑場與看台"],
];

/** 台灣時間的「n 天前」，以 UTC 00:00 表示（與系統儲存日期的方式一致） */
function daysAgo(n: number): Date {
  const tw = new Date(Date.now() + 8 * 60 * 60 * 1000 - n * 24 * 60 * 60 * 1000);
  return new Date(`${tw.toISOString().slice(0, 10)}T00:00:00.000Z`);
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const name of CATEGORIES) {
    await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
  }
  for (const [name, description] of LOCATIONS) {
    await prisma.location.upsert({ where: { name }, update: { description }, create: { name, description } });
  }

  const people = [
    { account: "admin01", name: "陳管理", email: "admin01@campus.edu.tw", phone: "0912-345-678", role: "ADMIN" },
    { account: "desk01", name: "林服務", email: "desk01@campus.edu.tw", phone: "02-2345-6789", role: "STAFF" },
    { account: "desk02", name: "黃櫃台", email: "desk02@campus.edu.tw", phone: "02-2345-6790", role: "STAFF" },
    { account: "stu001", name: "王小明", email: "stu001@campus.edu.tw", phone: "0922-111-222", role: "USER" },
    { account: "stu002", name: "李小華", email: "stu002@campus.edu.tw", phone: "0933-333-444", role: "USER" },
    { account: "stu003", name: "張同學", email: "stu003@campus.edu.tw", phone: null, role: "USER" },
    { account: "prof01", name: "周老師", email: "prof01@campus.edu.tw", phone: "0955-666-777", role: "USER" },
  ];
  const users: Record<string, number> = {};
  for (const p of people) {
    const u = await prisma.user.upsert({
      where: { account: p.account },
      update: {},
      create: { ...p, passwordHash },
    });
    users[p.account] = u.id;
  }

  // 已有物品資料時不重複建立，讓 seed 可以安全地重複執行
  if ((await prisma.item.count()) > 0) {
    console.log("已有物品資料，略過範例物品。");
    return;
  }

  const cat = Object.fromEntries((await prisma.category.findMany()).map((c) => [c.name, c.id]));
  const loc = Object.fromEntries((await prisma.location.findMany()).map((l) => [l.name, l.id]));

  type Seed = {
    name: string; cat: string; loc: string; by: string; type: "LOST" | "FOUND"; days: number;
    desc: string; status: string; storage?: string; secret?: string;
  };

  const seeds: Seed[] = [
    { name: "黑色皮夾", cat: "錢包與證件", loc: "圖書館", by: "desk01", type: "FOUND", days: 1, status: "OPEN", storage: "服務台 A 櫃", desc: "黑色對折皮夾，內有數張卡片，在三樓自習區座位上發現。", secret: "內有一張學生證，姓名開頭為王" },
    { name: "學生證套", cat: "錢包與證件", loc: "學生餐廳", by: "stu002", type: "FOUND", days: 2, status: "OPEN", desc: "透明學生證套，裡面夾著一張悠遊卡，在二樓用餐區桌上。" },
    { name: "iPhone 手機", cat: "手機與電子產品", loc: "第一教學大樓", by: "desk01", type: "FOUND", days: 3, status: "OPEN", storage: "服務台 保險櫃", desc: "深藍色手機，背面貼有一張小熊貼紙，在 201 教室後排座位拾獲。", secret: "鎖定畫面是一隻柴犬" },
    { name: "無線藍牙耳機", cat: "手機與電子產品", loc: "體育館", by: "desk02", type: "FOUND", days: 4, status: "OPEN", storage: "服務台 B 櫃", desc: "白色藍牙耳機與充電盒，在健身房置物櫃旁發現。" },
    { name: "藍色後背包", cat: "書包與文具", loc: "第二教學大樓", by: "stu003", type: "FOUND", days: 2, status: "PENDING_REVIEW", desc: "深藍色後背包，側邊有水壺袋，放在電腦教室門口。", secret: "內有紅色筆記本" },
    { name: "計算機", cat: "書包與文具", loc: "第一教學大樓", by: "desk02", type: "FOUND", days: 6, status: "OPEN", storage: "服務台 B 櫃", desc: "灰色工程用計算機，背面有簽字筆寫的英文縮寫。" },
    { name: "長柄黑傘", cat: "雨傘與生活用品", loc: "校門口", by: "desk01", type: "FOUND", days: 5, status: "OPEN", storage: "雨傘架", desc: "黑色長柄自動傘，握把為木頭材質。" },
    { name: "保溫水壺", cat: "雨傘與生活用品", loc: "圖書館", by: "desk01", type: "FOUND", days: 8, status: "OPEN", storage: "服務台 C 櫃", desc: "銀色不鏽鋼保溫瓶，容量 500ml，瓶身貼有一張星星貼紙。" },
    { name: "鑰匙串", cat: "其他物品", loc: "操場", by: "desk02", type: "FOUND", days: 10, status: "OPEN", storage: "服務台 A 櫃", desc: "一串三支鑰匙，附有紅色皮革吊飾。" },
    { name: "眼鏡盒與眼鏡", cat: "其他物品", loc: "行政大樓", by: "desk01", type: "FOUND", days: 12, status: "OPEN", storage: "服務台 A 櫃", desc: "黑框眼鏡放在藍色硬殼眼鏡盒內。" },
    { name: "悠遊卡", cat: "錢包與證件", loc: "校門口", by: "stu001", type: "FOUND", days: 7, status: "READY_FOR_PICKUP", storage: "服務台 保險櫃", desc: "粉紅色卡通圖案悠遊卡，在公車站旁撿到。" },
    { name: "筆電充電器", cat: "手機與電子產品", loc: "圖書館", by: "desk02", type: "FOUND", days: 15, status: "RETURNED", storage: "服務台 B 櫃", desc: "65W 筆電變壓器，黑色，線材上有白色標籤。" },
    { name: "運動外套", cat: "其他物品", loc: "體育館", by: "stu003", type: "FOUND", days: 20, status: "CLOSED", desc: "灰色連帽外套，沒有明顯特徵。" },
    { name: "紅色筆記本", cat: "書包與文具", loc: "圖書館", by: "stu001", type: "LOST", days: 2, status: "OPEN", desc: "紅色線圈筆記本，封面有手寫的課程名稱「系統分析」，在三樓遺失。" },
    { name: "黑色錢包", cat: "錢包與證件", loc: "學生餐廳", by: "stu002", type: "LOST", days: 1, status: "OPEN", desc: "黑色短夾，內有學生證和健保卡，中午用餐後發現不見。" },
    { name: "AirPods 耳機", cat: "手機與電子產品", loc: "第二教學大樓", by: "prof01", type: "LOST", days: 3, status: "OPEN", desc: "白色耳機盒，盒蓋內側有刻字，下午上課後遺失。" },
    { name: "藍色雨傘", cat: "雨傘與生活用品", loc: "第一教學大樓", by: "stu003", type: "LOST", days: 4, status: "OPEN", desc: "寶藍色折疊傘，傘柄有一個小吊飾。" },
    { name: "機車鑰匙", cat: "其他物品", loc: "學生宿舍區", by: "stu001", type: "LOST", days: 6, status: "OPEN", desc: "山葉機車鑰匙，附有一個橘色鑰匙圈。" },
  ];

  const itemIds: Record<string, number> = {};
  for (const s of seeds) {
    const item = await prisma.item.create({
      data: {
        name: s.name,
        categoryId: cat[s.cat],
        locationId: loc[s.loc],
        userId: users[s.by],
        itemType: s.type,
        description: s.desc,
        secretFeature: s.secret ?? null,
        foundDate: daysAgo(s.days),
        status: s.status,
        storageLocation: s.storage ?? null,
        reviewedById: s.status === "PENDING_REVIEW" ? null : users["admin01"],
        reviewNote: s.status === "CLOSED" ? "物品已逾期處理，歸還至學務處" : null,
      },
    });
    itemIds[s.name] = item.id;
  }

  const admin = users["admin01"];

  // 待審核的認領申請
  await prisma.claim.create({
    data: { itemId: itemIds["黑色皮夾"], userId: users["stu001"], description: "我的皮夾是黑色對折款，裡面有學生證、一張玉山銀行金融卡，還有一張便利商店集點卡。", contactInfo: "0922-111-222" },
  });
  await prisma.claim.create({
    data: { itemId: itemIds["iPhone 手機"], userId: users["stu002"], description: "手機背面有小熊貼紙，鎖定畫面是我家的柴犬照片，手機殼是深藍色矽膠材質。", contactInfo: "stu002@campus.edu.tw" },
  });
  await prisma.claim.create({
    data: { itemId: itemIds["iPhone 手機"], userId: users["prof01"], description: "我的手機是深藍色，今天上午在 201 教室使用過，忘記帶走。", contactInfo: "0955-666-777" },
  });

  // 已被拒絕的申請
  await prisma.claim.create({
    data: { itemId: itemIds["保溫水壺"], userId: users["stu003"], description: "我的保溫瓶是銀色的，在圖書館遺失。", contactInfo: "0966-888-999", status: "REJECTED", reviewerId: admin, reviewNote: "描述過於簡略，無法與拾獲物核對，請補充瓶身貼紙等特徵後重新申請", reviewedAt: new Date() },
  });

  // 已通過、待交接
  const approved = await prisma.claim.create({
    data: { itemId: itemIds["悠遊卡"], userId: users["stu002"], description: "粉紅色卡通圖案悠遊卡，卡片背面有我名字縮寫 LXH，約三百元餘額。", contactInfo: "0933-333-444", status: "APPROVED", reviewerId: admin, reviewNote: "特徵相符", reviewedAt: new Date() },
  });
  await prisma.itemHandover.create({
    data: { itemId: itemIds["悠遊卡"], claimId: approved.id, receiverId: users["stu002"], status: "PENDING", storageLocation: "服務台 保險櫃" },
  });

  // 已完成交接
  const done = await prisma.claim.create({
    data: { itemId: itemIds["筆電充電器"], userId: users["stu001"], description: "65W 黑色變壓器，線材上有我貼的白色標籤，標籤寫著 WXM。", contactInfo: "stu001@campus.edu.tw", status: "APPROVED", reviewerId: admin, reviewNote: "標籤內容相符", reviewedAt: daysAgo(13) },
  });
  await prisma.itemHandover.create({
    data: { itemId: itemIds["筆電充電器"], claimId: done.id, receiverId: users["stu001"], staffId: users["desk02"], status: "COMPLETED", handoverDate: daysAgo(12), storageLocation: "服務台 B 櫃" },
  });

  console.log(`種子資料完成。所有示範帳號的密碼都是：${DEMO_PASSWORD}`);
  console.log("帳號：admin01（管理員）、desk01 / desk02（服務台）、stu001 / stu002 / stu003 / prof01（一般使用者）");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
