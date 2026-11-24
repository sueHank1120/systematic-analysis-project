# 校園失物招領暨認領管理平台

學生與教職員可以登記遺失物與拾獲物、搜尋物品、線上申請認領。管理員審核拾獲物與認領申請，服務台人員管理存放位置並完成交接。

技術：Next.js 15（App Router）、TypeScript、Tailwind CSS 4、Prisma 6、SQLite。前端與後端在同一個專案，後端是 `src/app/api` 底下的 REST API。

## 快速開始

需要 Node.js 20 以上。

```bash
npm install
cp .env.example .env     # Windows PowerShell：Copy-Item .env.example .env
# 編輯 .env，把 AUTH_SECRET 換成自己產生的隨機字串（至少 32 字元）
npm run setup            # 產生 Prisma Client、建立資料庫、寫入範例資料
npm run dev              # 開啟 http://localhost:3000
```

如果 PowerShell 擋掉 `npm` 或 `npx`（出現「已停用指令碼執行」），改用 `npm.cmd`、`npx.cmd`。

產生 `AUTH_SECRET`：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 示範帳號

所有範例帳號的密碼都是 `Campus1234`。正式使用前請刪除或更換。

| 帳號 | 角色 | 可以做什麼 |
|---|---|---|
| `admin01` | 管理員 | 審核拾獲物與認領、管理物品與使用者、看報表 |
| `desk01`、`desk02` | 服務台人員 | 登記存放位置、完成物品交接、直接公開拾獲物 |
| `stu001`、`stu002`、`stu003`、`prof01` | 一般使用者 | 登記、搜尋、申請認領 |

## 使用流程

```
使用者登記拾獲物 ──► 管理員審核 ──► 公開（招領中）
                                       │
失主搜尋、提出認領申請 ◄───────────────┘
        │
管理員核對特徵 ──通過──► 物品變「待領取」，自動建立「待交接」紀錄
        │                                     │
        └─拒絕（需寫理由）                    服務台核對證件、確認交接
                                               │
                                          物品變「已領取」
```

- 服務台與管理員登記的拾獲物不需要審核，直接公開。
- 遺失物登記後直接公開，不需要審核。
- 一件物品通過一筆認領後，其他待審核的申請會自動退回。
- 拾獲者可以填「隱藏特徵」，只有管理員與服務台看得到，用來核對認領者說的是否正確。

## 畫面與路由

| 路由 | 畫面 | 角色 |
|---|---|---|
| `/login`、`/register` | 登入、註冊 | 所有人 |
| `/` | 首頁：搜尋、最新拾獲物、分類、登記入口、我的認領紀錄 | 已登入 |
| `/items/new/found`、`/items/new/lost` | 拾獲、遺失物品登記 | 已登入 |
| `/search` | 搜尋結果：關鍵字、類型、分類、地點、日期篩選 | 已登入 |
| `/items/[id]` | 物品詳情 | 已登入 |
| `/items/mine` | 我的登記 | 已登入 |
| `/claims/new?itemId=` | 認領申請 | 已登入 |
| `/claims/mine` | 我的認領紀錄與領取進度 | 已登入 |
| `/admin/reviews` | 審核拾獲物與認領申請 | 管理員 |
| `/admin/items` | 物品管理：存放位置、結案 | 服務台、管理員（結案限管理員） |
| `/handovers` | 物品交接紀錄 | 服務台、管理員 |
| `/admin/users` | 使用者管理 | 管理員 |
| `/reports` | 統計總覽 | 管理員 |
| `/reports/found-items` | 拾獲物品統計表 | 管理員 |
| `/reports/claims` | 認領紀錄報表 | 管理員 |
| `/reports/unclaimed` | 未領取物品報表 | 管理員 |

報表支援日期篩選、列印（瀏覽器列印，已有列印樣式）與 CSV 下載（可直接用 Excel 開啟中文）。

## 資料模型

資料表與欄位名稱對應系統分析文件（`prisma/schema.prisma` 的 `@@map` 與 `@map`）。

```mermaid
erDiagram
  USER ||--o{ ITEM : "登記 (User_ID)"
  CATEGORY ||--o{ ITEM : "分類"
  LOCATION ||--o{ ITEM : "地點"
  ITEM ||--o{ ITEM_PHOTO : "照片"
  USER ||--o{ CLAIM : "申請 (User_ID)"
  ITEM ||--o{ CLAIM : "被申請"
  USER ||--o{ CLAIM : "審核 (Reviewer_ID)"
  CLAIM ||--o| ITEM_HANDOVER : "通過後產生"
  ITEM ||--o{ ITEM_HANDOVER : "交接"
  USER ||--o{ ITEM_HANDOVER : "領取人 (Receiver_ID)"
  USER ||--o{ ITEM_HANDOVER : "交接人員 (Staff_ID)"
```

- **CLAIM** 是 USER 與 ITEM 之間多對多關係的組合實體：一位使用者可以申請多件物品，一件物品也可以被多人申請。它另外記錄特徵描述、聯絡方式、審核狀態與審核人。
- **ITEM_HANDOVER** 連結 ITEM、領取人（USER）與交接人員（USER）。認領通過時建立「待交接」，服務台確認後改為「已完成」並填入交接人員與時間。
- 相對於原始設計，另外加了 `ITEM.Storage_Location`（存放位置）、`ITEM.Secret_Feature`（隱藏特徵）、`ITEM.Reviewer_ID` 與 `ITEM.Review_Note`（拾獲物審核），以及 `CLAIM.Contact_Info`、`ITEM_HANDOVER.Claim_ID`。

狀態值：

| 欄位 | 值 |
|---|---|
| `Item_Status` | `PENDING_REVIEW` 待審核、`OPEN` 招領中、`READY_FOR_PICKUP` 待領取、`RETURNED` 已領取、`CLOSED` 已結案 |
| `Review_Status`（CLAIM） | `PENDING`、`APPROVED`、`REJECTED` |
| `Handover_Status` | `PENDING` 待交接、`COMPLETED` 已完成 |
| `Role` | `USER`、`STAFF`、`ADMIN` |

## 輸入驗證規則

前後端使用同一份規則（`src/lib/validation.ts`），錯誤訊息會標在對應欄位上。

| 欄位 | 規則 |
|---|---|
| 學校帳號 | 必填，4 到 20 字元，只能用英文字母、數字、`_`、`.`、`-`，不可重複 |
| 密碼 | 必填，8 到 64 字元，至少一個英文字母與一個數字 |
| 姓名 | 必填，1 到 30 字 |
| 電子郵件 | 必填，格式正確，最多 100 字元，不可重複 |
| 電話 | 選填，只能含數字、`+`、`-`、空白，8 到 15 字元 |
| 物品名稱 | 必填，2 到 50 字 |
| 物品分類、地點 | 必填，必須是資料庫中存在的項目 |
| 拾獲、遺失日期 | 必填，格式 `YYYY-MM-DD` 的真實日期，不可晚於今天，不可早於一年前 |
| 物品描述 | 必填，10 到 500 字 |
| 隱藏特徵 | 選填，最多 200 字 |
| 照片 | 選填，最多 3 張，每張 5 MB 以下，依檔案內容判斷必須是 JPG、PNG 或 WebP |
| 認領特徵描述 | 必填，10 到 500 字 |
| 認領聯絡方式 | 必填，必須是電子郵件或電話，最多 100 字元 |
| 審核理由 | 拒絕時必填，2 到 200 字；通過時選填 |
| 存放位置 | 選填，最多 50 字 |

## API

回應格式：成功 `{ "ok": true, "data": ... }`，失敗 `{ "ok": false, "error": "訊息", "fields": { "欄位": "訊息" } }`。

| 方法與路徑 | 說明 | 角色 |
|---|---|---|
| `POST /api/auth/register`、`/login`、`/logout` | 註冊、登入、登出 | 公開 |
| `GET /api/auth/me` | 目前使用者 | 已登入 |
| `GET /api/meta` | 分類與地點清單 | 已登入 |
| `GET /api/items` | 搜尋（`q`、`type`、`category`、`location`、`from`、`to`、`page`） | 已登入 |
| `POST /api/items` | 登記物品（`multipart/form-data`，欄位 `photos` 可多張） | 已登入 |
| `GET /api/items/:id` | 物品詳情 | 已登入 |
| `PATCH /api/items/:id` | 設定存放位置、結案或重新公開 | 服務台、管理員 |
| `POST /api/items/:id/review` | 審核拾獲物 | 管理員 |
| `GET /api/claims`、`POST /api/claims` | 我的認領紀錄、提出申請 | 已登入 |
| `POST /api/claims/:id/review` | 審核認領 | 管理員 |
| `POST /api/handovers/:id/complete` | 確認交接 | 服務台、管理員 |
| `PATCH /api/users/:id` | 改角色、停用帳號 | 管理員 |
| `GET /api/photos/:id` | 讀取照片（需登入且有權限看該物品） | 已登入 |
| `GET /api/reports/:type` | `found-items`、`claims`、`unclaimed`；加 `?format=csv` 下載 | 管理員 |

## 安全設計

- 密碼用 bcrypt 雜湊。登入失敗時，帳號不存在與密碼錯誤回傳同一則訊息，並照樣做一次雜湊比對。
- Session 是簽章的 JWT，放在 `httpOnly`、`SameSite=Lax` 的 cookie（正式環境加 `Secure`），8 小時過期。每次請求都重新查資料庫，帳號被停用或角色被改，立刻生效。
- 角色檢查在每個 API 與頁面的伺服器端執行，不只靠前端隱藏按鈕。
- 非 GET 請求若帶有 `Origin`，必須與網站同源，擋掉跨站請求。
- 同一來源與帳號連續登入失敗 5 次，暫時鎖定 15 分鐘。
- 上傳的照片依檔案內容判斷格式，用隨機檔名存在 `uploads/`（不在 `public/`），只能透過需要登入並檢查物品權限的 `/api/photos/:id` 讀取。
- 資料庫查詢全部經由 Prisma 參數化。CSV 匯出會處理 `=`、`+`、`-`、`@` 開頭的儲存格，避免 Excel 公式注入。
- 待審核的拾獲物、已結案物品與隱藏特徵，只有登記人、服務台與管理員看得到。

## 指令

| 指令 | 說明 |
|---|---|
| `npm run dev` | 開發伺服器 |
| `npm run build`、`npm start` | 建置與啟動正式版 |
| `npm test` | 執行測試（使用獨立的 `prisma/test.db`，不影響開發資料） |
| `npm run typecheck` | TypeScript 型別檢查 |
| `npm run setup` | 產生 Prisma Client、建立資料庫並寫入範例資料 |
| `npm run db:seed` | 只寫入範例資料（已有物品時會略過） |

要重置資料庫，刪除 `prisma/dev.db` 與 `uploads/` 後再執行 `npm run setup`。

## 專案結構

```
prisma/              schema.prisma、seed.ts
src/app/             頁面與 API 路由（App Router）
src/components/      表單、卡片、狀態標示等元件
src/lib/             驗證、session、API 工具、上傳、CSV
src/lib/services/    業務邏輯（auth、items、claims、handovers、users、reports）
tests/               驗證規則與完整業務流程測試
.claude/skills/      安裝的設計與 UX skills（.kiro/skills 內容相同）
```

## 已知限制

- 登入失敗鎖定存在單一程序的記憶體中，重啟會清空，多台伺服器之間不共用。正式環境應改用 Redis 等共用儲存。
- 照片存在本機磁碟，部署到無狀態環境（例如 serverless）時需改成物件儲存。
- 系統不會寄出通知信，審核結果要在「我的認領紀錄」查看。
- `npm audit` 回報的 7 項問題都在需要升大版本才能修正的套件：Prisma CLI 的相依套件（只在開發時使用）、PostCSS（Next 內建，只處理本專案的 CSS）、Zod 3（需要超大集合型輸入才會觸發，本專案只驗證字串與數字）。升級到 Next 16、Zod 4、Prisma 7 時一併處理。
