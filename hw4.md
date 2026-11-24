# 作業 4：UML 類別圖、循序圖與活動圖

專題：校園失物招領暨認領管理平台
組長：蘇弘元（C113118127）　組員：蔡宗勳（C113118111）、高靖筌（C113118130）

本文件的類別名稱、屬性與方法，對應 `campus-lost-found/` 內的實作。使用案例編號沿用 [hw3.md](hw3.md)。

## 1. 類別圖

系統分兩層：**實體類別**只保存資料（對應資料庫資料表），**服務類別**放業務規則。實體類別沒有自己的行為，檢查與狀態轉換都在服務類別裡做，所以實體類別圖不寫方法。

### 1.1 實體類別圖

```mermaid
classDiagram
    direction LR

    class User {
        +int id
        +string account
        -string passwordHash
        +string name
        +string email
        +string phone
        +Role role
        +bool isActive
        +datetime createdAt
    }

    class Category {
        +int id
        +string name
    }

    class Location {
        +int id
        +string name
        +string description
    }

    class Item {
        +int id
        +string name
        +ItemType itemType
        +string description
        +string secretFeature
        +date foundDate
        +ItemStatus status
        +string storageLocation
        +string reviewNote
        +datetime createdAt
    }

    class ItemPhoto {
        +int id
        +string path
        +datetime uploadDate
    }

    class Claim {
        +int id
        +string description
        +string contactInfo
        +datetime claimDate
        +ClaimStatus status
        +string reviewNote
        +datetime reviewedAt
    }

    class ItemHandover {
        +int id
        +datetime handoverDate
        +HandoverStatus status
        +string storageLocation
        +datetime createdAt
    }

    class Role {
        <<enumeration>>
        USER
        STAFF
        ADMIN
    }

    class ItemType {
        <<enumeration>>
        LOST
        FOUND
    }

    class ItemStatus {
        <<enumeration>>
        PENDING_REVIEW
        OPEN
        READY_FOR_PICKUP
        RETURNED
        CLOSED
    }

    class ClaimStatus {
        <<enumeration>>
        PENDING
        APPROVED
        REJECTED
    }

    class HandoverStatus {
        <<enumeration>>
        PENDING
        COMPLETED
    }

    User "1" --> "0..*" Item : 登記
    User "0..1" --> "0..*" Item : 審核拾獲物
    Category "1" --> "0..*" Item : 分類
    Location "1" --> "0..*" Item : 地點
    Item "1" *-- "0..*" ItemPhoto : 照片

    User "1" --> "0..*" Claim : 申請人
    User "0..1" --> "0..*" Claim : 審核人
    Item "1" --> "0..*" Claim : 被申請

    Claim "1" -- "0..1" ItemHandover : 通過後產生
    Item "1" --> "0..*" ItemHandover : 交接
    User "1" --> "0..*" ItemHandover : 領取人
    User "0..1" --> "0..*" ItemHandover : 交接人員

    User ..> Role
    Item ..> ItemType
    Item ..> ItemStatus
    Claim ..> ClaimStatus
    ItemHandover ..> HandoverStatus
```

說明：

- **Claim（認領申請）** 是 User 與 Item 的組合實體，把「一位使用者申請多件物品、一件物品被多人申請」的多對多關係拆開，並多記錄特徵描述、聯絡方式、審核狀態與審核人。
- **ItemHandover（交接紀錄）** 連結物品、領取人與交接人員。`staff` 在待交接時是空的，確認交接後才填入。
- **ItemPhoto** 與 Item 是組合關係：物品刪除時照片一併刪除。
- `passwordHash` 為私有欄位，不會出現在任何 API 回應。
- `Item.secretFeature` 只有服務台人員與管理員看得到。

### 1.2 服務類別圖

```mermaid
classDiagram
    direction TB

    class ApiGuard {
        +withApi(handler, options) Response
        -assertSameOrigin(req)
        -assertLoginAllowed(key)
    }

    class AuthService {
        +registerUser(input) User
        +authenticate(account, password) User
    }

    class ItemService {
        +createItem(actor, input, files) Item
        +searchItems(params) ItemPage
        +latestFoundItems(limit) Item[]
        +listMyItems(actor) Item[]
        +getItemDetail(actor, id) ItemDetail
        +listPendingItems() Item[]
        +reviewItem(actor, id, decision, note) Item
        +listItemsForManagement(filter) Item[]
        +updateItem(actor, id, patch) Item
    }

    class ClaimService {
        +createClaim(actor, input) Claim
        +listMyClaims(actor) Claim[]
        +listClaimsForReview(status) Claim[]
        +reviewClaim(actor, claimId, decision, note) Claim
    }

    class HandoverService {
        +listHandovers(status) ItemHandover[]
        +completeHandover(actor, id) ItemHandover
    }

    class UserService {
        +listUsers() User[]
        +updateUser(actor, id, patch) User
    }

    class ReportService {
        +buildReport(type, filter) Report
        +overviewStats() Stats
    }

    class UploadService {
        +saveImage(file) string
        +removeImages(filenames)
        +sniffImage(bytes) ImageKind
    }

    class User
    class Item
    class Claim
    class ItemHandover

    ApiGuard ..> AuthService : 呼叫
    ApiGuard ..> ItemService : 呼叫
    ApiGuard ..> ClaimService : 呼叫
    ApiGuard ..> HandoverService : 呼叫
    ApiGuard ..> UserService : 呼叫
    ApiGuard ..> ReportService : 呼叫

    ItemService ..> UploadService : 儲存照片
    AuthService ..> User
    UserService ..> User
    ItemService ..> Item
    ClaimService ..> Claim
    ClaimService ..> Item : 更新狀態
    ClaimService ..> ItemHandover : 通過時建立
    HandoverService ..> ItemHandover
    HandoverService ..> Item : 更新狀態
    ReportService ..> Item
    ReportService ..> Claim
```

說明：`ApiGuard` 是所有 API 共用的入口：檢查請求來源、確認登入與角色，再呼叫服務。每個服務的方法都會再檢查一次角色或資料狀態，不依賴入口的檢查。

---

## 2. 使用案例一：提出認領申請（UC-05）

### 2.1 循序圖

```mermaid
sequenceDiagram
    autonumber
    actor U as 一般使用者
    participant F as 認領表單 ClaimForm
    participant G as ApiGuard
    participant A as POST /api/claims
    participant S as ClaimService
    participant D as 資料庫

    U->>F: 填寫特徵描述與聯絡方式，按送出
    F->>G: POST /api/claims，內容為 itemId、description、contactInfo

    G->>G: 檢查請求來源是否同源
    G->>D: 用 session 查詢使用者
    D-->>G: 使用者資料
    alt 未登入或帳號已停用
        G-->>F: 401 請先登入
        F-->>U: 顯示錯誤訊息
    end

    G->>A: 交給路由處理
    A->>A: 用 claimInputSchema 驗證欄位
    alt 欄位不符規則
        A-->>F: 400 與各欄位的錯誤訊息
        F-->>U: 在欄位下方顯示錯誤
    end

    A->>S: createClaim(user, input)
    S->>D: 查詢物品
    D-->>S: 物品資料
    alt 物品不存在
        S-->>F: 404 找不到要認領的物品
    else 物品不是拾獲物
        S-->>F: 400 只能對拾獲物品提出認領申請
    else 物品狀態不是招領中
        S-->>F: 409 這件物品目前無法認領
    else 物品是申請人自己登記的
        S-->>F: 403 不能認領自己登記的物品
    end

    S->>D: 查詢申請人對這件物品的待審核申請
    D-->>S: 查詢結果
    alt 已有待審核申請
        S-->>F: 409 你已經對這件物品提出申請
    end

    S->>D: 建立認領申請，狀態為 PENDING
    D-->>S: 認領編號
    S-->>A: 認領編號與狀態
    A-->>F: 201 建立成功
    F-->>U: 導向我的認領紀錄，顯示認領申請已送出
```

### 2.2 活動圖

```mermaid
flowchart TD
    START(["開始"])
    END1(["結束"])

    subgraph L1["一般使用者"]
        U1["在物品詳情頁按<br/>這是我的，我要認領"]
        U2["填寫物品特徵描述<br/>確認聯絡方式"]
        U3["按送出認領申請"]
        U4["修正欄位後重新送出"]
        U5["查看我的認領紀錄"]
    end

    subgraph L2["系統"]
        S1{"物品是招領中的拾獲物<br/>且不是自己登記<br/>且沒有待審核申請？"}
        S2["顯示認領申請表單"]
        S3["顯示無法申請的說明"]
        S4{"欄位驗證通過？<br/>特徵描述 10 到 500 字<br/>聯絡方式為信箱或電話"}
        S5["顯示各欄位的錯誤訊息"]
        S6{"伺服器再次檢查<br/>物品狀態與重複申請"}
        S7["顯示錯誤訊息"]
        S8["建立認領申請<br/>狀態為待審核"]
        S9["顯示認領申請已送出"]
    end

    START --> U1 --> S1
    S1 -- 否 --> S3 --> END1
    S1 -- 是 --> S2 --> U2 --> U3 --> S4
    S4 -- 否 --> S5 --> U4 --> U3
    S4 -- 是 --> S6
    S6 -- 不通過 --> S7 --> END1
    S6 -- 通過 --> S8 --> S9 --> U5 --> END1
```

---

## 3. 使用案例二：審核認領申請（UC-08）

### 3.1 循序圖

```mermaid
sequenceDiagram
    autonumber
    actor AD as 管理員
    participant UI as 審核按鈕 ReviewActions
    participant G as ApiGuard
    participant A as POST /api/claims/[id]/review
    participant S as ClaimService
    participant D as 資料庫

    AD->>UI: 核對描述後按通過，或按拒絕並填寫理由
    UI->>G: POST，內容為 decision 與 note
    G->>G: 檢查同源、登入、角色是否為管理員
    alt 不是管理員
        G-->>UI: 403 你沒有權限執行這個操作
    end

    G->>A: 交給路由處理
    A->>A: 用 reviewDecisionSchema 驗證
    alt 拒絕但沒有填理由
        A-->>UI: 400 拒絕時必須填寫理由
        UI-->>AD: 在理由欄顯示錯誤
    end

    A->>S: reviewClaim(admin, claimId, decision, note)
    S->>D: 開始交易，查詢認領申請與物品
    D-->>S: 申請與物品資料

    alt 找不到申請
        S-->>UI: 404 找不到這筆認領申請
    else 審核人就是申請人
        S-->>UI: 403 不能審核自己提出的申請
    else 申請已不是待審核
        S-->>UI: 409 這筆申請已經審核過了
    end

    alt decision 為 REJECT
        S->>D: 認領設為 REJECTED，寫入審核人、理由、時間
        D-->>S: 完成
    else decision 為 APPROVE
        S->>D: 條件更新，只在物品為 OPEN 時改成 READY_FOR_PICKUP
        alt 沒有任何資料被更新
            S->>D: 取消交易
            S-->>UI: 409 這件物品目前無法通過認領
        else 更新成功
            S->>D: 認領設為 APPROVED，寫入審核人與時間
            S->>D: 同物品其他待審核申請設為 REJECTED
            S->>D: 建立交接紀錄，狀態為 PENDING，領取人為申請人
            D-->>S: 完成
        end
    end

    S->>D: 提交交易
    S-->>A: 申請編號與新狀態
    A-->>UI: 200 審核完成
    UI-->>AD: 重新整理清單，這筆申請從待審核消失
```

### 3.2 活動圖

```mermaid
flowchart TD
    START(["開始"])
    END1(["結束"])

    subgraph L1["管理員"]
        A1["開啟審核頁面<br/>查看待審核的認領申請"]
        A2["核對申請人描述<br/>與拾獲物資料、隱藏特徵"]
        A3{"描述是否相符？"}
        A4["按通過，安排領取"]
        A5["按拒絕<br/>填寫拒絕理由"]
    end

    subgraph L2["系統"]
        S1{"審核人是申請人本人？"}
        S2{"申請仍是待審核？"}
        S3{"拒絕時理由<br/>至少 2 個字？"}
        S4["顯示錯誤訊息，不變更資料"]
        S5["認領設為已拒絕<br/>記錄審核人與理由"]
        SD{"審核決定"}
        S6{"物品仍是招領中？"}
        S7["取消交易<br/>顯示物品目前無法通過認領"]
        S8["認領設為已通過<br/>物品設為待領取"]
        S9["同物品其他待審核申請<br/>自動設為已拒絕"]
        S10["建立待交接紀錄"]
        S11["重新整理審核清單"]
    end

    START --> A1 --> A2 --> A3
    A3 -- 相符 --> A4 --> S1
    A3 -- 不符 --> A5 --> S3
    S3 -- 否 --> S4 --> END1
    S3 -- 是 --> S1
    S1 -- 是 --> S4
    S1 -- 否 --> S2
    S2 -- 否 --> S4
    S2 -- 是 --> SD
    SD -- 拒絕 --> S5 --> S11
    SD -- 通過 --> S6
    S6 -- 否 --> S7 --> END1
    S6 -- 是 --> S8 --> S9 --> S10 --> S11 --> END1
```

> 兩條路徑（通過、拒絕）都會先檢查「審核人是否為申請人本人」與「申請是否仍為待審核」。拒絕時另外在最前面檢查理由是否至少 2 個字（由輸入驗證負責）。

---

## 4. 使用案例三：確認物品交接（UC-10）

### 4.1 循序圖

```mermaid
sequenceDiagram
    autonumber
    actor R as 領取人
    actor ST as 服務台人員
    participant UI as 交接按鈕 HandoverButton
    participant G as ApiGuard
    participant A as POST /api/handovers/[id]/complete
    participant S as HandoverService
    participant D as 資料庫

    R->>ST: 到服務台，出示證件
    ST->>ST: 依存放位置取出物品，核對證件
    ST->>UI: 按確認已交給領取人
    UI->>ST: 跳出確認視窗，顯示領取人姓名
    alt 服務台人員按取消
        ST-->>UI: 取消，不送出任何請求
    end
    ST->>UI: 確認

    UI->>G: POST /api/handovers/:id/complete
    G->>G: 檢查同源、登入、角色是否為服務台人員或管理員
    alt 角色不符
        G-->>UI: 403 你沒有權限執行這個操作
    end

    G->>A: 交給路由處理
    A->>S: completeHandover(staff, id)
    S->>D: 開始交易，查詢交接紀錄與物品
    D-->>S: 交接紀錄與物品資料

    alt 找不到交接紀錄
        S-->>UI: 404 找不到這筆交接紀錄
    else 狀態不是待交接
        S-->>UI: 409 這筆交接已經完成
    else 交接人員就是領取人
        S-->>UI: 403 不能為自己經手交接
    end

    S->>D: 條件更新，只在狀態為 PENDING 時改成 COMPLETED，寫入交接人員與時間
    alt 沒有任何資料被更新（同時被他人完成）
        S->>D: 取消交易
        S-->>UI: 409 這筆交接已經完成
    else 更新成功
        S->>D: 物品狀態改為 RETURNED
        S->>D: 提交交易
        S-->>A: 交接編號與狀態 COMPLETED
        A-->>UI: 200 完成
        UI-->>ST: 重新整理清單，顯示已完成
        ST->>R: 交付物品
    end
```

### 4.2 活動圖

```mermaid
flowchart TD
    START(["開始"])
    END1(["結束"])

    subgraph L1["領取人"]
        R1["攜帶證件到服務台"]
        R2["收到物品"]
    end

    subgraph L2["服務台人員"]
        T1["在物品交接頁找到<br/>待交接的紀錄"]
        T2["依存放位置取出物品<br/>核對領取人證件"]
        T3{"證件與<br/>領取人相符？"}
        T4["不進行確認<br/>交接紀錄維持待交接"]
        T5["按確認已交給領取人"]
        T6{"確認視窗<br/>是否按確認？"}
        T7["交付物品"]
    end

    subgraph L3["系統"]
        S1{"角色為服務台人員<br/>或管理員？"}
        S2{"交接仍是待交接<br/>且交接人員不是領取人？"}
        S3["顯示錯誤訊息，不變更資料"]
        S4["交接設為已完成<br/>記錄交接人員與時間"]
        S5["物品設為已領取"]
        S6["重新整理清單<br/>顯示已完成"]
    end

    START --> R1 --> T1 --> T2 --> T3
    T3 -- 否 --> T4 --> END1
    T3 -- 是 --> T5 --> T6
    T6 -- 取消 --> END1
    T6 -- 確認 --> S1
    S1 -- 否 --> S3 --> END1
    S1 -- 是 --> S2
    S2 -- 否 --> S3
    S2 -- 是 --> S4 --> S5 --> S6 --> T7 --> R2 --> END1
```

---

## 5. 三個使用案例的串接

三個使用案例依序發生，物品與申請的狀態隨之轉換：

| 步驟 | 使用案例 | 物品狀態 | 認領狀態 | 交接狀態 |
|---|---|---|---|---|
| 1 | 拾獲物公開後 | 招領中 | 無 | 無 |
| 2 | UC-05 提出認領申請 | 招領中 | 待審核 | 無 |
| 3 | UC-08 審核通過 | 待領取 | 已通過 | 待交接 |
| 4 | UC-10 確認交接 | 已領取 | 已通過 | 已完成 |
| 3 的另一條路徑 | UC-08 審核拒絕 | 招領中（其他人仍可申請） | 已拒絕 | 無 |
