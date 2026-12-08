# 校園設施資訊平台－資料庫 ERD 規格書（最終版 v3）

> 本版本為「最終確認架構」。相較 v2：(1) 移除維修圖片功能（`repair_image` 資料表及 Supabase Storage），列入暫不實作；(2) 新增 `public_user_info` View，用於在不公開 `identity_code` 的前提下顯示評論及維修紀錄的作者（見第 3.11 節）。修訂內容見第 12 節。
> 其他文件若與本文件衝突，以本文件為準。

## 1. 文件目的

本文件定義校園設施資訊平台的資料庫架構（ERD），作為 Supabase PostgreSQL 建置及 React 前端開發的依據。

主要功能：

* 查看校園建築物、樓層及設施資訊。
* 查看設施目前的使用狀態。
* 查看廁所及個別單間資訊。
* 使用者對設施留下評論及評分。
* 維修人員新增及管理維修紀錄。
* 行政人員管理所有設施資料。

技術架構：

* 資料庫：Supabase PostgreSQL
* 認證：Supabase Auth
* 前端：React

---

## 2. ERD 整體架構

```mermaid
erDiagram
    AUTH_USERS ||--|| APP_USER : "帳號對應"

    APP_USER ||--o| STUDENT : "身份"
    APP_USER ||--o| FACULTY : "身份"
    APP_USER ||--o| ADMIN : "身份"
    APP_USER ||--o| MAINTENANCE : "身份"

    BUILDING ||--o{ FLOOR : "包含"
    FLOOR ||--o{ FACILITY : "包含"

    FACILITY ||--o| BATHROOM : "廁所本體"
    BATHROOM ||--o{ BATHROOM_STALL : "包含單間"
    FACILITY ||--o| BATHROOM_STALL : "單間設施"

    APP_USER ||--o{ COMMENT : "發表"
    FACILITY ||--o{ COMMENT : "收到評論"

    APP_USER ||--o{ REPAIR_RECORD : "建立"
    FACILITY ||--o{ REPAIR_RECORD : "維修紀錄"

    AUTH_USERS {
        uuid id PK
    }

    APP_USER {
        uuid user_id PK,FK
        varchar name
        varchar role
        varchar identity_code UK
        timestamptz created_at
        timestamptz updated_at
    }

    STUDENT {
        uuid user_id PK,FK
    }

    FACULTY {
        uuid user_id PK,FK
    }

    ADMIN {
        uuid user_id PK,FK
    }

    MAINTENANCE {
        uuid user_id PK,FK
    }

    BUILDING {
        bigint building_id PK
        varchar building_name
    }

    FLOOR {
        bigint floor_id PK
        bigint building_id FK
        int floor_number
    }

    FACILITY {
        bigint facility_id PK
        bigint floor_id FK
        varchar facility_name
        varchar facility_type
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }

    BATHROOM {
        bigint facility_id PK,FK
    }

    BATHROOM_STALL {
        bigint stall_id PK
        bigint bathroom_id FK
        bigint facility_id FK
        varchar stall_name
        int stall_number
        boolean accessible
        boolean male
        boolean female
        boolean all_gender
    }

    COMMENT {
        bigint review_id PK
        uuid user_id FK
        bigint facility_id FK
        text review_text
        int score
        timestamptz created_at
        timestamptz updated_at
    }

    REPAIR_RECORD {
        bigint record_id PK
        uuid user_id FK
        bigint facility_id FK
        text record_text
        timestamptz created_at
        timestamptz updated_at
    }
```

資料表共 12 張：app_user、student、faculty、admin、maintenance、building、floor、facility、bathroom、bathroom_stall、comment、repair_record（不含 Supabase Auth 管理的 auth.users）。

另有 1 個 View：`public_user_info`（見第 3.11 節），不屬於資料表。

---

## 3. 資料表詳細設計

### 3.1 AUTH_USERS

由 Supabase Auth 自動管理，不自行建立。

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| id | UUID | 使用者唯一識別碼，PK |

* Email、密碼及登入驗證由 Supabase Auth 管理。
* `app_user.user_id` 必須對應 `auth.users.id`。

### 3.2 APP_USER

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| user_id | UUID | PK、FK(auth.users.id) | 對應 Auth 帳號 |
| name | VARCHAR(50) | NOT NULL | 姓名 |
| role | VARCHAR(20) | NOT NULL、CHECK | 使用者身份 |
| identity_code | VARCHAR(50) | NOT NULL、UNIQUE | 身份編碼（全域唯一） |
| created_at | TIMESTAMPTZ | NOT NULL、DEFAULT now() | 建立時間 |
| updated_at | TIMESTAMPTZ | NOT NULL、DEFAULT now() | 修改時間 |

role 允許值：student、faculty、admin、maintenance。

規則：

* 一個使用者只能有一種身份。
* 身份由使用者註冊時自行選擇，不使用核准機制。
* 身份編碼由使用者自行填寫，**全域唯一**（不同身份也不可使用相同編碼）。
* 註冊後使用者不可修改 role；可修改 name 與 identity_code（須通過唯一性）。
* 不儲存 Email 或密碼。
* 不建立 super_admin。
* **`app_user` 本體只允許使用者讀取自己的列**；他人的公開資訊（user_id、name、role）一律透過 `public_user_info` View 取得，`identity_code` 不得公開給他人。

### 3.3 STUDENT / FACULTY / ADMIN / MAINTENANCE

四張身份子表，結構相同：

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| user_id | UUID | PK、FK(app_user.user_id) ON DELETE CASCADE | 對應使用者 |

用途：標記使用者身份，並作為權限判斷的依據之一。

**一致性與互斥（由資料庫保證，不依賴前端）：**

1. 子表資料**不由前端直接寫入**，一律由 Trigger 依 `app_user.role` 自動建立。
2. `app_user` 新增時，Trigger 於對應子表建立一筆資料。
3. `app_user.role` 註冊後**禁止修改**（Trigger 擋下），因此子表不需處理身份轉換。
4. 子表不開放 INSERT / UPDATE / DELETE 給一般使用者（RLS 全擋），只允許 SELECT 自己的資料。
5. 一個 user_id 在四張子表中只會出現在與 role 相符的那一張。

> 權限判斷實作時，統一以 `app_user.role` 為單一事實來源；子表為身份標記及 ERD 完整性用途。

### 3.4 BUILDING

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| building_id | BIGINT | PK、IDENTITY | 建築物編號 |
| building_name | VARCHAR(50) | NOT NULL | 建築物名稱 |

本表不設 created_at / updated_at。

### 3.5 FLOOR

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| floor_id | BIGINT | PK、IDENTITY | 樓層編號 |
| building_id | BIGINT | FK(building)、NOT NULL、ON DELETE CASCADE | 所屬建築物 |
| floor_number | INT | NOT NULL | 樓層數字 |

* UNIQUE(building_id, floor_number)。
* 本表不設 created_at / updated_at。

### 3.6 FACILITY

核心資料表。廁所本體及廁所單間都必須有對應的 facility 資料。

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| facility_id | BIGINT | PK、IDENTITY | 設施編號 |
| floor_id | BIGINT | FK(floor)、NOT NULL、ON DELETE CASCADE | 所屬樓層 |
| facility_name | VARCHAR(100) | NOT NULL | 設施名稱 |
| facility_type | VARCHAR(20) | NOT NULL、CHECK | 設施類型 |
| status | VARCHAR(20) | NOT NULL、CHECK | 使用狀態 |
| created_at | TIMESTAMPTZ | NOT NULL、DEFAULT now() | 建立時間 |
| updated_at | TIMESTAMPTZ | NOT NULL、DEFAULT now() | 修改時間 |

* facility_type：bathroom、elevator、ramp、lactation。
* status：available、unavailable。

權限：所有人可查看；admin 可新增、修改、刪除；maintenance 只能修改 `status`；其他使用者不可修改。

### 3.7 BATHROOM

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| facility_id | BIGINT | PK、FK(facility) ON DELETE CASCADE | 廁所本體的 facility |

* 只有 `facility_type = 'bathroom'` 的 facility 才能建立 bathroom 資料（Trigger 檢查）。
* **同一個 facility 不可同時存在於 `bathroom` 與 `bathroom_stall`**（Trigger 雙向檢查）。

### 3.8 BATHROOM_STALL

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| stall_id | BIGINT | PK、IDENTITY | 單間資料編號 |
| bathroom_id | BIGINT | FK(bathroom.facility_id)、NOT NULL、ON DELETE CASCADE | 所屬廁所 |
| facility_id | BIGINT | FK(facility)、UNIQUE、NOT NULL、ON DELETE CASCADE | 對應單間設施 |
| stall_name | VARCHAR(50) | NOT NULL | 單間名稱 |
| stall_number | INT | NOT NULL | 單間數字編號 |
| accessible | BOOLEAN | NOT NULL、DEFAULT false | 是否無障礙 |
| male | BOOLEAN | NOT NULL、DEFAULT false | 是否男廁 |
| female | BOOLEAN | NOT NULL、DEFAULT false | 是否女廁 |
| all_gender | BOOLEAN | NOT NULL、DEFAULT false | 是否性別友善 |

規則：

* 一間廁所可有多個單間；一個單間只屬於一間廁所，且只對應一筆 facility。
* 單間名稱、單間編號**可以重複**。
* accessible、male、female、all_gender 互不排斥。
* 單間的 facility 其 `facility_type` 必須為 bathroom。
* **單間 facility 的 floor_id 必須與所屬廁所本體 facility 的 floor_id 相同**（Trigger 檢查，包含之後修改 floor_id 時也需檢查）。
* 單間 facility 不可與 bathroom_id 指向的是同一筆 facility。

### 3.9 COMMENT

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| review_id | BIGINT | PK、IDENTITY | 評論編號 |
| user_id | UUID | FK(app_user)、NOT NULL | 發表者 |
| facility_id | BIGINT | FK(facility)、NOT NULL、ON DELETE CASCADE | 評論對象 |
| review_text | TEXT | NULL | 評論內容 |
| score | INT | NOT NULL、CHECK 1~5 | 評分 |
| created_at | TIMESTAMPTZ | NOT NULL、DEFAULT now() | 建立時間 |
| updated_at | TIMESTAMPTZ | NOT NULL、DEFAULT now() | 修改時間 |

* 允許同一使用者對同一設施留下多筆評論，不設 (user_id, facility_id) UNIQUE。
* 使用者只能修改、刪除自己的評論，user_id 不可被修改。

### 3.10 REPAIR_RECORD

| 欄位 | 型別 | 限制 | 說明 |
| --- | --- | --- | --- |
| record_id | BIGINT | PK、IDENTITY | 維修紀錄編號 |
| user_id | UUID | FK(app_user)、NOT NULL | 維修人員 |
| facility_id | BIGINT | FK(facility)、NOT NULL、ON DELETE CASCADE | 維修對象 |
| record_text | TEXT | NULL | 維修內容 |
| created_at | TIMESTAMPTZ | NOT NULL、DEFAULT now() | 建立時間（即維修時間） |
| updated_at | TIMESTAMPTZ | NOT NULL、DEFAULT now() | 修改時間 |

* 作者必須為 maintenance（RLS 與 Trigger 雙重確認）。
* 只能修改、刪除自己的紀錄，user_id 不可被修改。
* 不另設「維修時間」欄位，以 created_at 代表。

### 3.11 PUBLIC_USER_INFO（View，非資料表）

用途：在不公開 `identity_code` 的前提下，讓所有使用者（含 anon）能顯示評論及維修紀錄的作者姓名與身份。

| 欄位 | 來源 | 說明 |
| --- | --- | --- |
| user_id | app_user.user_id | 使用者識別碼 |
| name | app_user.name | 姓名 |
| role | app_user.role | 身份 |

規則：

* **只含上述三欄**，不含 identity_code、created_at、updated_at；不得擴充其他欄位。
* **列範圍**：僅包含「至少發表過一則評論，或建立過一筆維修紀錄」的使用者（EXISTS 條件）。從未發言的使用者不會出現在此 View。
* **執行權限**：以 View 擁有者權限執行（**不使用 security_invoker**），因為需要讀取他人在 `app_user` 的列，而 `app_user` 本體的 RLS 只允許讀自己。此為 RLS_GUIDE 第 15 節的例外條款。
* **GRANT**：對 anon、authenticated 授予 SELECT；不授予 INSERT、UPDATE、DELETE。
* **已知取捨**：anon 可批次讀取全部「已發言者」的姓名與身份，範圍不超過公開內容本來就顯示的作者。
* 使用者本人的個人資料頁仍讀取 `app_user` 本體（含自己的 identity_code），不經過此 View。
* 剛註冊、尚未發言的使用者不在此 View 內，不影響其自身功能。

---

## 4. 資料表關係及基數

| 主資料表 | 從資料表 | 關係 | 說明 |
| --- | --- | --- | --- |
| auth.users | app_user | 1:1 | 一個 Auth 帳號對應一筆使用者資料 |
| app_user | student / faculty / admin / maintenance | 1:0..1 | 依 role 由 Trigger 建立，互斥 |
| building | floor | 1:N | 一棟建築物有多個樓層 |
| floor | facility | 1:N | 一個樓層有多個設施 |
| facility | bathroom | 1:0..1 | 廁所本體 |
| bathroom | bathroom_stall | 1:N | 一間廁所有多個單間 |
| facility | bathroom_stall | 1:0..1 | 單間對應一筆設施 |
| app_user | comment | 1:N | |
| facility | comment | 1:N | |
| app_user | repair_record | 1:N | |
| facility | repair_record | 1:N | |

---

## 5. 全系統資料完整性規則

### 5.1 使用者身份

1. 一個帳號只能有一種身份。
2. role 只能為 student、faculty、admin、maintenance。
3. identity_code 全域唯一、NOT NULL。
4. 身份由使用者自行選擇，不使用核准機制。
5. 身份子表由 Trigger 依 role 建立，前端不可寫入；role 註冊後不可修改，確保子表與 role 永遠一致且互斥。
6. 不建立 super_admin。
7. 建立 app_user 的 Trigger 必須驗證 role 與欄位格式，且 user_id 只能對應該次註冊的 auth.users。
8. identity_code 不得被他人讀取；他人的公開資訊只能透過 `public_user_info` 取得。

### 5.2 建築物及樓層

1. 一棟建築物可有多個樓層，一個樓層只屬於一棟建築物。
2. UNIQUE(building_id, floor_number)。
3. admin 可新增、修改、刪除大樓與樓層；刪除時下層資料以 CASCADE 處理（廁所本體須確保其單間 facility 一併刪除，見第 6 節）。

### 5.3 設施

1. 每個設施必須屬於一個樓層。
2. facility_type 與 status 必須符合允許值。
3. 廁所本體與單間皆需對應 facility。
4. bathroom 資料只能對應 type = bathroom 的 facility。
5. 同一 facility 不可同時是廁所本體與單間。
6. 單間與其廁所必須位於同一樓層（同一大樓隨之成立）。
7. maintenance 只能修改 `facility.status`；admin 可管理所有設施。

### 5.4 評論

評分 1～5；對應有效使用者與設施；允許重複評論；僅能修改／刪除自己的評論；時間自動管理。

### 5.5 維修紀錄

對應有效使用者與設施；只有 maintenance 可新增；僅能修改／刪除自己的紀錄；時間自動管理。

---

## 6. 刪除規則

本專題採直接刪除，不保留歷史資料。

### 6.1 刪除設施

* 資料庫：comment、repair_record 以 CASCADE 刪除。
* **若刪除的是廁所本體**：`bathroom → bathroom_stall` 雖會 CASCADE，但各單間自己的 `facility` 是 bathroom_stall 的父表，**不會**被連帶刪除。因此刪除廁所本體必須透過受控 Function（或 BEFORE DELETE Trigger），先找出所有單間的 facility 一併刪除，避免孤立資料。
* **若刪除的是單間**：刪除該單間的 facility 即可（`bathroom_stall` 隨 CASCADE 刪除）。不可只刪 bathroom_stall 而留下 facility。

### 6.2 刪除維修紀錄

直接刪除該筆維修紀錄，只有該筆紀錄的作者可以刪除。

### 6.3 刪除大樓／樓層

admin 可刪除。範圍涵蓋其下所有樓層、設施（含廁所與單間）、評論及維修紀錄。刪除前前端必須明確提示影響範圍。

CASCADE 觸發的設施刪除仍須確保廁所本體的 BEFORE DELETE Trigger 生效，不得留下孤立的單間 facility（須實測確認）。

### 6.4 刪除使用者帳號

第一版不實作。維持待確認事項。

---

## 7. 權限設計摘要

| 功能 | 未登入 | student | faculty | admin | maintenance |
| --- | --- | --- | --- | --- | --- |
| 查看大樓／樓層／設施 | ✓ | ✓ | ✓ | ✓ | ✓ |
| 查看評論 | ✓ | ✓ | ✓ | ✓ | ✓ |
| 查看維修紀錄 | ✓ | ✓ | ✓ | ✓ | ✓ |
| 查看作者公開資訊（public_user_info） | ✓ | ✓ | ✓ | ✓ | ✓ |
| 新增評論 | ✗ | ✓ | ✓ | ✓ | ✓ |
| 修改／刪除自己的評論 | ✗ | ✓ | ✓ | ✓ | ✓ |
| 新增維修紀錄 | ✗ | ✗ | ✗ | ✗ | ✓ |
| 修改／刪除自己的維修紀錄 | ✗ | ✗ | ✗ | ✗ | ✓ |
| 修改設施狀態（status） | ✗ | ✗ | ✗ | ✓ | ✓ |
| 新增／修改設施基本資料 | ✗ | ✗ | ✗ | ✓ | ✗ |
| 刪除設施 | ✗ | ✗ | ✗ | ✓ | ✗ |
| 新增／修改／刪除大樓、樓層 | ✗ | ✗ | ✗ | ✓ | ✗ |

補充：

* 使用者只能修改自己的 name、identity_code；Email 與密碼透過 Supabase Auth。
* `app_user` 本體只允許讀取自己的列。
* 身份子表不開放寫入。
* maintenance 的 UPDATE 必須以欄位層級限制（例如 Trigger 檢查除 status 外欄位不得變動），不能只靠前端。
* RLS 必須在資料庫實際實作；前端隱藏按鈕不是權限保護。

---

## 8. 時間欄位規則

需要 created_at 與 updated_at：app_user、facility、comment、repair_record。

* created_at：DEFAULT now()。
* updated_at：由 Trigger 自動更新。
* 一律使用 `timestamptz`，以 UTC 為基準。

BUILDING、FLOOR、BATHROOM、BATHROOM_STALL 及四張身份子表**不設**時間欄位。

---

## 9. 暫不實作的功能

1. super_admin。
2. admin、maintenance 身份核准系統。
3. 大樓、樓層、廁所的開放／封閉狀態。
4. 封閉狀態自動連動設施狀態（含 effective_status）。
5. 刪除設施後的歷史資料保存。
6. 已刪除評論及維修紀錄的復原。
7. 刪除使用者帳號。
8. 設施地圖與座標、設施狀態變更歷史、評論檢舉。
9. **維修圖片及 Supabase Storage**（`repair_image` 資料表、`repair-images` bucket、Storage Policy、Edge Function 清理流程）。此功能相對獨立，日後可作為獨立模組加回（掛在 `repair_record` 之下），屆時須重新規劃並升版 ERD。

---

## 10. ERD 與實際 SQL 的一致性要求

1. `app_user.user_id` 使用 UUID，對應 `auth.users.id`。
2. 身份子表由 Trigger 維護，role 不可修改。
3. `facility` 同時支援一般設施、廁所本體及廁所單間。
4. `bathroom_stall.facility_id` 必須唯一。
5. 單間與其廁所必須位於同一樓層。
6. 同一 facility 不可同時是廁所本體與單間。
7. 評論不得設定使用者與設施的複合唯一限制。
8. 時間欄位由資料庫自動管理，一律 timestamptz。
9. 刪除廁所本體須一併刪除單間的 facility，包含由大樓或樓層 CASCADE 觸發的情況。
10. RLS 必須確保使用者不能操作其他人的資料。
11. `public_user_info` View 只含 user_id、name、role，只包含已發表評論或建立維修紀錄的使用者，開放 anon 與 authenticated 的 SELECT，並以擁有者權限執行；`app_user` 本體只允許讀自己的列。
12. 不得存在 `repair_image` 資料表及任何 Storage 相關物件。

若需修改資料表、欄位或關係，應同步更新本文件。

---

## 11. 修訂紀錄

### v1 → v2

| # | 修訂內容 |
| --- | --- |
| 1 | 新增：同一 facility 不可同時為廁所本體與單間（Trigger） |
| 2 | 新增：刪除廁所本體須連帶刪除單間 facility（受控 Function／Trigger） |
| 3 | 明確：身份子表由 Trigger 依 role 建立，role 註冊後不可修改，以保證一致與互斥 |
| 4 | `repair_image.image_url` 新增 UNIQUE，並說明儲存的是 object path |
| 5 | 所有時間欄位統一為 timestamptz |
| 6 | 確認 building、floor 不設時間欄位 |
| 7 | 新增 admin 刪除大樓／樓層規則，下層以 CASCADE，Storage 走清理流程 |
| 8 | 刪除使用者帳號：第一版不實作 |
| 9 | `app_user.identity_code` 補上 NOT NULL（註冊必填，原版僅 UNIQUE） |
| 10 | 明確：維修時間以 created_at 代表 |
| 11 | 明確：Storage 清理機制與圖片格式／大小限制為待確認，不自行新增資料表 |

### v2 → v3

| # | 修訂內容 |
| --- | --- |
| 1 | 移除維修圖片功能：刪除 `repair_image` 資料表（第 3.11 節舊版）、相關關係、Mermaid 實體、Storage 設計（舊第 9 節）、Storage 清理規則（舊第 6.4 節）及圖片相關完整性規則（舊第 5.6 節） |
| 2 | 資料表由 13 張降為 12 張；`repair_record` 欄位不變，不新增欄位 |
| 3 | 新增 `public_user_info` View（第 3.11 節）：只含 user_id、name、role；只包含已發言者；開放 anon 與 authenticated 的 SELECT；以擁有者權限執行（RLS_GUIDE 第 15 節例外條款） |
| 4 | `app_user` 本體 SELECT 改為只允許讀自己的列，解決 identity_code 不公開的待確認事項 |
| 5 | 維修紀錄刪除簡化為直接刪除；刪除規則移除所有 Storage 清理描述 |
| 6 | 「暫不實作」新增：維修圖片及 Supabase Storage |
| 7 | 移除待確認事項：圖片格式與大小、圖片數量上限、Storage 清理機制（因功能移除）；identity_code 保護方式（已決策） |