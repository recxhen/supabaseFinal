# 校園設施管理平台 — 開發紀錄

## 1. 專案基本資訊

專案名稱：Campus Facility Platform

技術：

* Supabase
* React

目前階段：**RLS Policy 完成（開發順序第 6 步結束）**。資料庫端（資料表、Functions／Triggers、Views、RLS）全部完成並通過測試。下一步為開發順序第 7 步：建立 React 專案。

最終架構依據：**ERD.md v3**。所有文件與 ERD.md 衝突時，以 ERD.md 為準。

## 2. 開發狀態

| 項目 | 狀態 |
| --- | --- |
| 專案需求整理 | 已完成 |
| ERD | 已確認為最終版（v3） |
| 規格文件對齊 ERD | 已完成（見第 8 節） |
| Supabase 專案建立 | 已完成 |
| 資料表建立（12 張） | 已完成 |
| Constraints（資料表層） | 已完成（PK、FK、UNIQUE、CHECK、DEFAULT） |
| Index | 已完成 |
| RLS 啟用 | 已完成 |
| Functions／Triggers 模組 1：updated_at | 已完成 |
| Functions／Triggers 模組 2：使用者模組 | 已完成 |
| Functions／Triggers 模組 3：廁所模組 | 已完成 |
| Functions／Triggers 模組 4：權限相關 | 已完成 |
| Views（facility_details、public_user_info） | 已完成 |
| RLS Policy（輔助 Function、資料表權限、35 條 Policy） | 已完成 |
| React 專案 | 未開始 |
| Auth 整合 | 未開始 |
| 設施查詢 | 未開始 |
| 評論功能 | 未開始 |
| 維修功能 | 未開始 |
| 行政管理 | 未開始 |
| 整合測試 | 未開始 |

## 3. 已確認的設計決策（以 ERD.md v3 為準）

### 技術

* 使用 Supabase 作為後端及資料庫（Database、Auth、RLS）。
* 使用 React 作為前端。
* 不強制使用其他技術或套件。
* UI 不要求精美，以操作直覺為優先。
* 不使用 Supabase Storage、Edge Function，不使用 service_role。

### 使用者

* 身份為 student、faculty、admin、maintenance；不設置 super_admin。
* 使用者資料表為 `app_user`，另有 student、faculty、admin、maintenance 四張身份子表。
* 身份子表由 Trigger 依 role 自動建立，前端不可寫入。
* 註冊時自行選擇身份，不使用身份申請及核准系統。
* 註冊後 role 及 user_id 不可修改。
* 身份編碼（identity_code）自行填寫，為 NOT NULL，且**全域唯一**（不同身份也不可重複）。
* 一個帳號只能有一種身份。
* `app_user` 本體只允許使用者讀取自己的列。
* 使用者不可讀取他人的 identity_code。
* 註冊資料（name、role、identity_code）由前端放入 Auth 註冊 metadata，資料庫 Trigger 驗證並建立 app_user；user_id 一律使用該次建立的 auth.users.id。

### 作者公開資訊（public_user_info View）

* 只含 user_id、name、role，不含 identity_code，不得擴充其他欄位。
* 只包含至少發表過一則評論或建立過一筆維修紀錄的使用者（EXISTS 條件）。
* 開放 anon 與 authenticated 的 SELECT；不授予 INSERT、UPDATE、DELETE。
* 以 View 擁有者權限執行（不使用 security_invoker），為 RLS_GUIDE 第 14.2 節的唯一例外條款。
* 已知取捨：anon 可批次讀取全部已發言者的姓名與身份，範圍不超過公開內容本來就顯示的作者。
* 使用者本人的個人資料頁仍讀取 `app_user` 本體。
* 實作：擁有者為 `postgres`；額外加 `security_barrier = true`（防禦性設定，不改變欄位或列範圍）。

### 設施

* 結構：building → floor → facility。
* 廁所由 `bathroom`（廁所本體）及 `bathroom_stall`（單間）組成，兩者皆有對應的 facility，facility_type 皆為 bathroom。
* 單間保留名稱及數字編號；單間名稱及編號**可重複**。
* 單間類型可重疊（accessible、male、female、all_gender 互不排斥）。
* 單間與所屬廁所本體必須位於同一樓層。
* 同一個 facility 不可同時是廁所本體與單間。
* facility 狀態欄位為 `status`（available / unavailable），不計算有效狀態。
* maintenance 只能修改 facility.status，不可修改設施基本資料（RLS 放行列，Trigger 限制欄位）。
* admin 可管理所有設施、大樓及樓層。
* 設施直接刪除；不使用 Soft Delete；不保留刪除後的歷史資料。
* 刪除廁所本體時，必須一併刪除所有單間自己的 facility。

### 評論

* 評分範圍 1～5。
* 允許同一使用者重複評論。
* 使用者只能修改及刪除自己的評論。
* user_id 建立後不可修改。

### 維修

* 只有 maintenance 可以新增維修紀錄。
* maintenance 只能修改及刪除自己的紀錄。
* user_id 建立後不可修改。
* 維修時間以 created_at 代表。
* `repair_record` 欄位不變，維修圖片功能移除後不新增任何欄位。

### 刪除

* 刪除大樓、樓層、設施、維修紀錄時，資料庫以 CASCADE 處理關聯資料，不需要額外後端流程。
* 刪除廁所本體時單間 facility 一併刪除，改由 `bathroom_stall` 的 AFTER DELETE Trigger 達成（見第九次紀錄的設計決策），涵蓋刪本體、刪單間、刪樓層、刪大樓、直接刪 bathroom_stall 所有路徑。
* 刪除使用者帳號第一版不實作。

### 時間

* 一律使用 timestamptz，以 UTC 為基準。
* app_user、facility、comment、repair_record 設有 created_at 及 updated_at。
* building、floor、bathroom、bathroom_stall 及身份子表不設時間欄位。
* updated_at 由 Trigger 自動更新，且一律覆蓋為 now()，用戶端無法偽造修改時間。

### 權限（RLS）

* 身份判斷一律使用輔助 Function（`current_app_role()`、`is_admin()`、`is_maintenance()`），以 `auth.uid()` 查 `app_user.role`；SECURITY DEFINER、固定 search_path、只授予 authenticated 執行。
* 12 張資料表先 REVOKE ALL，再最小授權：anon 只有公開資料表的 SELECT；`app_user` 對 authenticated 只授予 SELECT 與 `UPDATE (name, identity_code)` 的欄位層級權限；身份子表只授予 SELECT。
* anon 讀 `app_user`、身份子表會得到 permission denied（而非空結果）。
* UPDATE／DELETE 被 RLS 的 USING 擋下時**不報錯，只影響 0 列**；缺少權限或 WITH CHECK 不通過才報錯。

### 未登入使用者

* 可以查看公開設施、評論、維修紀錄及作者公開資訊。
* 不可以新增、修改或刪除資料。

## 4. 已移除的設計

### 第三次規格整理前已移除

* super_admin。
* role_application、身份申請及核准。
* facility.deleted_at、facility.deleted_by。
* Soft Delete。
* 已刪除設施歷史查詢。
* 單筆維修紀錄只能上傳一張圖片的限制。

### 第四次規格整理移除

* building、floor、restroom 的 open / closed 狀態。
* 設施有效狀態（effective_status）及 View 計算。
* 上層封閉自動連動設施狀態。
* `profiles` 資料表（改為 `app_user`）。
* `restroom` 資料表（改為 `bathroom` ＋ `bathroom_stall`）。
* `repair_record_images` 資料表及 `image_path` 欄位。
* facility 的 original_status、building_id、restroom_id、stall_number 及性別欄位（性別、無障礙欄位移至 bathroom_stall）。
* UNIQUE(role, identity_code)（改為 identity_code 全域 UNIQUE）。
* 「同一廁所內單間編號唯一」的限制。

### 第五次規格整理移除

* `repair_image` 資料表及其外鍵、索引、UNIQUE 約束。
* Supabase Storage：`repair-images` bucket 及所有 Storage Policy。
* Storage 路徑查詢 Function、圖片清理流程、Edge Function 規劃。
* 圖片數量上限 Trigger（原擬新增，因功能移除而取消）。
* 前端多張圖片上傳、預覽、移除、失敗處理等功能。
* STORAGE_GUIDE.md（整份文件刪除）。
* app_user 對他人公開 name、role 的 SELECT Policy（改由 public_user_info View 提供）。

## 5. 待確認事項

目前沒有影響第一版實作的待確認事項。

非第一版範圍，未經確認不得自行決定或加入：

| 事項 | 說明 |
| --- | --- |
| 維修圖片及 Storage | 已列為暫不實作；日後加回須重新規劃（格式與大小限制、數量上限、清理機制等）並升版 ERD |
| 帳號刪除功能 | 第一版不實作；若實作需規劃評論、維修紀錄的處理 |
| 設施地圖及座標 | 非第一版必要功能 |
| 設施狀態變更歷史 | 非第一版必要功能 |
| 評論檢舉或管理功能 | 非第一版必要功能 |

### 已處理的原待確認事項

| 事項 | 結果 |
| --- | --- |
| 圖片檔案格式及大小限制 | 因維修圖片功能移除而取消 |
| 每筆維修紀錄的圖片數量上限 | 因維修圖片功能移除而取消 |
| Storage 清理機制 | 因維修圖片功能移除而取消 |
| identity_code 不公開給他人的實作方式 | 已決定：受控 View（public_user_info），app_user 本體只讀自己的列 |

### 前端階段待決策（尚未決定，未經確認不新增資料庫物件）

| 事項 | 說明 |
| --- | --- |
| 註冊時「身份編碼重複」的錯誤辨識 | Supabase Auth 通常將 Trigger 例外轉成通用的 "Database error saving new user"，前端不一定能分辨是身份編碼重複或 Email 已存在；anon 無法讀取 app_user，註冊前也無法預先檢查。可能做法：另建只回傳布林值的檢查 Function（例如 `identity_code_available(text)`），需新增資料庫物件，須先經確認 |

## 6. 開發紀錄模板

### 開發日期：

### 開發階段：

### 開發項目：

### 新增檔案：

### 修改檔案：

### 新增資料庫物件：

### 修改的權限：

### 執行的 SQL：

### 測試內容：

### 測試結果：

### 尚未解決的問題：

### 下一步：

---

## 7. 開發歷史

### 第一次規格整理

完成初步需求整理及原始資料庫結構評估。

### 第二次規格整理

確認：

* restroom 與 facility 的關係。
* 保留單間名稱及數字編號。
* 允許重複評論。
* 不加入 super_admin。
* maintenance 可以修改設施狀態。

### 第三次規格整理

原先曾考慮身份核准及軟刪除，但後續決定簡化。

當時採用：

* 註冊自行選擇身份。
* 不使用身份核准系統。
* 設施直接刪除。
* 不保留已刪除設施歷史。
* 每筆維修紀錄可以有多張圖片。

其中與 ERD.md v2 衝突的部分，已由第四次規格整理取代；多張圖片部分已由第五次規格整理取代。

### 第四次規格整理

**確認 ERD.md 為最終架構（v2）**，並讓所有規格文件與其對齊。

* ERD v1 → v2：新增本體與單間互斥、刪除廁所連帶刪除單間 facility、身份子表一致性、timestamptz 統一、identity_code NOT NULL 等。
* 重寫或修訂 DATABASE_SPECIFICATION、PROJECT_SPECIFICATION、SUPABASE_SQL_GUIDE、RLS_GUIDE、REACT_FRONTEND_GUIDE、STORAGE_GUIDE、TEST_PLAN、PROJECT_INSTRUCTIONS、DEVELOPMENT_LOG。

### 第五次規格整理

**ERD.md 升版為 v3**，並讓所有規格文件與其對齊。

**1. 決策過程**

* 原先討論的四項待確認事項（圖片格式與大小、圖片數量上限、Storage 清理機制、identity_code 保護）原本傾向採用 Edge Function 與受控 View。
* 評估後決定**移除維修圖片功能**以大幅降低複雜度（可省去 repair_image、Storage、Edge Function、service_role 管理及大量測試），`repair_record` 不新增欄位。
* identity_code 保護採用受控 View：`public_user_info`。
* 該 View 開放 anon，並採「只回傳已發言者」的過濾，以縮小暴露面。
* 同意 RLS_GUIDE 的例外條款：`public_user_info` 為「不使用 SECURITY DEFINER View」規則的唯一例外。
* 直接刪除 STORAGE_GUIDE.md。

**2. 修訂文件**

| 文件 | 主要修訂 |
| --- | --- |
| ERD.md | 升版 v3：移除 repair_image 及 Storage 相關章節；新增 3.11 public_user_info View；資料表降為 12 張；app_user 只讀自己的列；暫不實作新增維修圖片；修訂紀錄合併 v1→v2 與 v2→v3 |
| DATABASE_SPECIFICATION.md | 移除 repair_image 及相關刪除、索引說明；新增第 12 節 public_user_info；刪除策略移除 Storage 欄位 |
| SUPABASE_SQL_GUIDE.md | 移除 repair_image 建表、6.11、6.12；新增 8.2 public_user_info（EXISTS 過濾、擁有者權限、GRANT）；其餘編號順延 |
| RLS_GUIDE.md | 移除 repair_image 與 Storage 章節；app_user SELECT 改為只讀自己；新增第 13 節 RLS 啟用清單與第 14.2 節例外條款；新增 View 測試要求 |
| REACT_FRONTEND_GUIDE.md | 移除圖片上傳章節；作者資訊改查 public_user_info；刪除流程改為直接資料庫刪除；新增查無作者資料的容錯要求 |
| TEST_PLAN.md | 移除圖片與 Storage 測試；新增 3.3 app_user 讀取、3.4 public_user_info 測試；新增測試帳號 student_3；新增 CASCADE 與 RLS 對 Trigger 的測試 |
| PROJECT_SPECIFICATION.md | 移除圖片功能及 Storage；新增 4.4 作者公開資訊；開發順序更新；暫不實作新增維修圖片 |
| PROJECT_INSTRUCTIONS.md | 文件清單移除 STORAGE_GUIDE；重要限制更新；待確認事項改為已處理 |
| STORAGE_GUIDE.md | 已刪除 |
| DEVELOPMENT_LOG.md | 本次整體紀錄 |

### 第六次：實作階段開始 — 建立資料表（開發順序第 2 步）

**開發階段**：Supabase 資料庫實作，第 2 步「建立 Supabase 資料表」。

**開發項目**：依 SUPABASE_SQL_GUIDE 第 2 節順序，建立 12 張資料表、資料表層 Constraints、Index，並先啟用 RLS（不建立任何 Policy，預設全部拒絕）。

**新增檔案**：無（直接於 Supabase SQL Editor 執行）。

**修改檔案**：DEVELOPMENT_LOG.md。

**新增資料庫物件**：

* 資料表（12 張，皆在 public schema）：app_user、student、faculty、admin、maintenance、building、floor、facility、bathroom、bathroom_stall、comment、repair_record。
* 主鍵：app_user、身份子表（user_id）、bathroom（facility_id）；其餘為 bigint GENERATED ALWAYS AS IDENTITY。
* 外鍵：依 SQL_GUIDE 第 4 節。comment.user_id、repair_record.user_id 使用預設 NO ACTION；其餘皆 ON DELETE CASCADE。
* UNIQUE：app_user.identity_code（全域）、floor(building_id, floor_number)、bathroom_stall.facility_id。
* CHECK：app_user.role、facility.facility_type、facility.status、comment.score（1～5）、app_user.name 與 identity_code 非空白。
* Index（7 個）：facility(floor_id)、facility(facility_type)、bathroom_stall(bathroom_id)、comment(facility_id)、comment(user_id)、repair_record(facility_id)、repair_record(user_id)。
* 實作決策：`app_user.name`、`identity_code` 額外加 `btrim(...) <> ''` 的 CHECK（超出 ERD 欄位限制的防禦性檢查，不改變欄位定義）；`floor.building_id` 不另建索引（由 UNIQUE 索引涵蓋）。

**修改的權限**：12 張資料表皆已 ENABLE ROW LEVEL SECURITY，尚無 Policy，anon 與 authenticated 暫時無法透過 API 存取任何資料表。

**執行的 SQL**：

1. 區塊 A：建立前檢查（任一表已存在即中止）。
2. 區塊 B：建立 12 張資料表及 7 個索引。
3. 區塊 C：12 張資料表啟用 RLS。

**測試內容**：

1. 確認 12 張資料表皆存在。
2. 確認不存在舊名稱資料表（profiles、restroom、repair_record_images、repair_image）。
3. 檢查 pg_constraint 約束清單。
4. 確認 12 張資料表 relrowsecurity 皆為 true。
5. 交易內約束行為測試（含 ROLLBACK）：合法資料寫入成功；重複樓層、不允許的 facility_type、不允許的 status 皆被擋下。

**測試結果**：驗證 1～5 全部通過。

### 第七次：Functions 與 Triggers 模組 1 — updated_at（開發順序第 3～4 步）

**開發階段**：Functions 與 Triggers，共分 4 個模組，每模組執行並測試後再進下一個。本次完成模組 1。

**開發項目**：建立 updated_at 自動更新機制，依 ERD 第 8 節，適用 app_user、facility、comment、repair_record。

**新增檔案**：無（直接於 Supabase SQL Editor 執行）。

**修改檔案**：DEVELOPMENT_LOG.md。

**新增資料庫物件**：

* Function：`public.set_updated_at()`
  * 回傳 trigger，LANGUAGE plpgsql。
  * 一律將 `NEW.updated_at` 設為 `now()`，即使用戶端手動傳入 updated_at 也會被覆蓋。
  * 非 SECURITY DEFINER，固定 `SET search_path = ''`，內部只使用 `now()`，不引用任何資料表。
* Trigger（皆為 BEFORE UPDATE、FOR EACH ROW）：
  * `trg_app_user_set_updated_at`（public.app_user）
  * `trg_facility_set_updated_at`（public.facility）
  * `trg_comment_set_updated_at`（public.comment）
  * `trg_repair_record_set_updated_at`（public.repair_record）

**修改的權限**：`public.set_updated_at()` 已 `REVOKE ALL ... FROM PUBLIC, anon, authenticated`。Trigger 觸發時不需要呼叫者具有 EXECUTE 權限，不影響運作。

**執行的 SQL**：

1. 區塊 A：建立前檢查（Function 或 Trigger 同名已存在即中止）。
2. 區塊 B：建立 Function、REVOKE 權限、建立 4 個 Trigger。

**測試內容**：

1. 查詢 pg_trigger，確認 4 個 Trigger 存在且為 BEFORE UPDATE。
2. 確認 Function 的 search_path 已固定，prosecdef 為 false。
3. 確認 anon、authenticated 無 EXECUTE 權限。
4. facility 行為測試（交易內執行並 ROLLBACK）：以 2000-01-01 建立資料，一般修改後 updated_at 更新且 created_at 不變；手動將 updated_at 改回過去，被 Trigger 覆蓋。

**測試結果**：驗證 1～4 全部通過。

### 第八次：Functions 與 Triggers 模組 2 — 使用者模組（開發順序第 3～4 步）

**開發階段**：Functions 與 Triggers，本次完成模組 2。

**開發項目**：依 SUPABASE_SQL_GUIDE 6.2、6.3、6.4，建立註冊流程（auth.users → app_user）、身份子表同步、role／user_id 不可修改；並補測 app_user 的 updated_at。

**新增檔案**：無（直接於 Supabase SQL Editor 執行）。

**修改檔案**：DEVELOPMENT_LOG.md。

**新增資料庫物件**：

* Function：`public.handle_new_auth_user()`
  * 回傳 trigger，LANGUAGE plpgsql，**SECURITY DEFINER**，固定 `SET search_path = ''`。
  * 讀取 `auth.users.raw_user_meta_data` 的 `name`、`role`、`identity_code`，先 `btrim`。
  * 驗證：姓名不可空、身份編碼不可空、role 必須為 student／faculty／admin／maintenance；失敗即 RAISE，整筆註冊回滾。
  * `user_id` 一律使用 `NEW.id`，不讀取 metadata 中的任何 UUID。
  * 捕捉 `app_user_identity_code_key` 的 unique_violation，轉為「身份編碼已被使用」訊息。
* Function：`public.sync_identity_table()`
  * 回傳 trigger，LANGUAGE plpgsql，**SECURITY DEFINER**，固定 `SET search_path = ''`。
  * 依 `NEW.role` 在 student／faculty／admin／maintenance 其中一張建立 user_id；role 不合法則 RAISE。
* Function：`public.prevent_app_user_immutable_change()`
  * 回傳 trigger，LANGUAGE plpgsql，非 SECURITY DEFINER，固定 `SET search_path = ''`。
  * 若 `role` 或 `user_id` 被改變即 RAISE。
* Trigger：
  * `trg_auth_user_created`（auth.users，AFTER INSERT）→ `handle_new_auth_user()`
  * `trg_app_user_sync_identity`（public.app_user，AFTER INSERT）→ `sync_identity_table()`
  * `trg_app_user_protect_immutable`（public.app_user，BEFORE UPDATE）→ `prevent_app_user_immutable_change()`

**修改的權限**：三個 Function 皆已 `REVOKE ALL ... FROM PUBLIC, anon, authenticated`。

**執行的 SQL**：

1. 區塊 A：建立前檢查（同名 Function 或 Trigger 已存在即中止）。
2. 區塊 B：建立 3 個 Function、REVOKE 權限、建立 3 個 Trigger。

**測試內容**：

1. 確認 3 個 Trigger 存在。
2. 確認 Function 設定：前兩個 `prosecdef = true`，第三個為 false，`proconfig` 皆含固定 search_path。
3. 確認 anon、authenticated 對三個 Function 皆無 EXECUTE 權限。
4. 整合行為測試（單一 DO 區塊，失敗自動回滾，結尾刪除測試帳號並檢查無殘留）：
   * 四種身份註冊成功，各自只出現在對應的身份子表。
   * 不合法 role、缺少 role、缺少姓名、缺少身份編碼、空白姓名／編碼、同身份重複編碼、跨身份重複編碼皆失敗，且不殘留 auth.users。
   * 修改 role、user_id 失敗，role 維持原值。
   * 修改 name、identity_code 成功；改成他人已使用的編碼失敗。
   * **補測 app_user 的 updated_at**：修改後更新、created_at 不變、手動偽造 updated_at 被覆蓋。

**測試結果**：驗證 1～4 全部通過（驗證 4 輸出 `ALL PASSED`）。

### 第九次：Functions 與 Triggers 模組 3 — 廁所模組（開發順序第 3～4 步）

**開發階段**：Functions 與 Triggers，本次完成模組 3。

**開發項目**：依 SUPABASE_SQL_GUIDE 6.5、6.6、6.7，建立廁所本體檢查、單間檢查、facility 修改 floor_id／facility_type 的關聯檢查，以及刪除時單間 facility 的連帶刪除。

**新增檔案**：無（直接於 Supabase SQL Editor 執行）。

**修改檔案**：DEVELOPMENT_LOG.md。

**新增資料庫物件**：

* Function（皆為回傳 trigger、LANGUAGE plpgsql、**SECURITY DEFINER**、固定 `SET search_path = ''`）：
  * `public.check_bathroom_integrity()`：bathroom 對應的 facility_type 必須為 bathroom；同一 facility 不可同時存在於 bathroom_stall。
  * `public.check_bathroom_stall_integrity()`：單間 facility 不可等於所屬本體；facility_type 必須為 bathroom；不可同時是本體；floor_id 必須與所屬本體相同。新增及修改皆檢查。
  * `public.check_facility_relations()`：facility 修改 floor_id 或 facility_type 時，本體或單間不可改成非 bathroom 類型；本體換樓層時其單間必須仍同樓層；單間換樓層時必須仍與本體同樓層。
  * `public.delete_stall_facility()`：bathroom_stall 資料被刪除後，一併刪除該單間自己的 facility。
* Trigger：
  * `trg_bathroom_check`（public.bathroom，BEFORE INSERT OR UPDATE）
  * `trg_bathroom_stall_check`（public.bathroom_stall，BEFORE INSERT OR UPDATE）
  * `trg_facility_check_relations`（public.facility，BEFORE UPDATE，`WHEN` 條件限定 floor_id 或 facility_type 改變時才觸發）
  * `trg_bathroom_stall_delete_facility`（public.bathroom_stall，AFTER DELETE）

**設計決策（與 SQL_GUIDE 6.7 的差異，已經使用者確認並測試通過）**：

* SQL_GUIDE 6.7 規劃「facility 的 BEFORE DELETE Trigger」，ERD 6.1 原文為「受控 Function（或 BEFORE DELETE Trigger）」，允許其他受控方式。
* 實作改掛在 `bathroom_stall` 的 **AFTER DELETE**。理由：BEFORE DELETE 在大樓或樓層 CASCADE 時，Trigger 先刪單間 facility，外層之後再碰到已被修改的列，可能報 `tuple to be deleted was already modified by an operation triggered by the current command`，結果依列處理順序而定。
* AFTER DELETE 讓所有刪除路徑（刪本體、刪單間 facility、刪樓層、刪大樓、直接刪 bathroom_stall）走同一出口，且直接刪 bathroom_stall 也不會留下孤立 facility。
* 若日後需改回 facility 的 BEFORE DELETE，須重新實測 CASCADE 情境。
* 刪除 Function 為 SECURITY DEFINER，不受呼叫者 RLS 阻擋（已於第十二次以 admin 實測確認）。

**已知限制**：

* 已有單間的廁所本體無法直接換樓層（逐列檢查時單間會暫時與本體不同樓）；需換樓層時須刪除後重建。
* 兩個 admin 同時操作同一間廁所的極端競態未特別處理（專題規模可接受）。

**修改的權限**：四個 Function 皆已 `REVOKE ALL ... FROM PUBLIC, anon, authenticated`。

**執行的 SQL**：

1. 區塊 A：建立前檢查（同名 Function 或 Trigger 已存在即中止）。
2. 區塊 B：建立 4 個 Function、REVOKE 權限、建立 4 個 Trigger。

**測試內容**：

1. 確認 4 個 Trigger 存在。
2. 確認 Function 設定：`prosecdef` 皆為 true，`proconfig` 皆含固定 search_path。
3. 確認 anon、authenticated 對四個 Function 皆無 EXECUTE 權限。
4. 整合行為測試（單一 DO 區塊，失敗自動回滾，結尾清理並檢查無孤立資料）：
   * 非 bathroom 類型建立本體失敗。
   * 單間：名稱與編號重複成功；facility 類型非 bathroom、與本體同一筆、與本體不同樓層皆失敗；修改單間 facility_id 指向不合格設施失敗。
   * 互斥：單間的 facility 不可建為本體；本體的 facility 不可建為單間。
   * facility 修改：單間或本體改樓層造成不一致失敗；不相關設施可正常改樓層；名稱、狀態可正常修改；本體或單間改成非 bathroom 類型失敗。
   * 刪除：刪單間 facility、直接刪 bathroom_stall、刪廁所本體（單間 facility 一併刪除）、**刪樓層 CASCADE**、**刪大樓 CASCADE**，皆不留下孤立 facility、bathroom、bathroom_stall。
   * 結尾檢查無殘留 T3 測試資料。

**測試結果**：驗證 1～4 全部通過（驗證 4 輸出 `ALL PASSED`）。

### 第十次：Functions 與 Triggers 模組 4 — 權限相關（開發順序第 3～4 步完成）

**開發階段**：Functions 與 Triggers，本次完成模組 4（最後一個模組）。

**開發項目**：依 SUPABASE_SQL_GUIDE 6.8、6.9、6.10，建立 maintenance 對 facility 的欄位限制、comment／repair_record 的 user_id 不可修改、維修紀錄作者必須為 maintenance；並補測 comment、repair_record 的 updated_at 及隨設施刪除的 CASCADE。

**新增檔案**：無（直接於 Supabase SQL Editor 執行）。

**修改檔案**：DEVELOPMENT_LOG.md。

**新增資料庫物件**：

* Function：`public.enforce_maintenance_facility_update()`
  * 回傳 trigger，LANGUAGE plpgsql，**SECURITY DEFINER**，固定 `SET search_path = ''`。
  * 操作者以 `auth.uid()` 對應 `app_user.role` 取得，不信任前端傳入值。
  * `auth.uid()` 為 NULL（SQL Editor／service_role）時不限制，視為受信任的管理操作。
  * role 為 maintenance 時，facility_id、floor_id、facility_name、facility_type、created_at 任一被改變即 RAISE（`insufficient_privilege`）；只比對這些欄位，因此 `status` 可改，`updated_at` 由另一個 Trigger 覆蓋。
* Function：`public.prevent_user_id_change()`
  * 回傳 trigger，LANGUAGE plpgsql，非 SECURITY DEFINER，固定 `SET search_path = ''`。
  * `user_id` 被改變即 RAISE（`check_violation`）；comment 與 repair_record 共用。
* Function：`public.check_repair_record_author()`
  * 回傳 trigger，LANGUAGE plpgsql，**SECURITY DEFINER**，固定 `SET search_path = ''`。
  * 新增及修改時，`NEW.user_id` 對應的 `app_user.role` 必須為 maintenance，否則 RAISE（`check_violation`）。
* Trigger：
  * `trg_facility_maintenance_limit`（public.facility，BEFORE UPDATE）
  * `trg_comment_protect_user_id`（public.comment，BEFORE UPDATE）
  * `trg_repair_record_protect_user_id`（public.repair_record，BEFORE UPDATE）
  * `trg_repair_record_check_author`（public.repair_record，BEFORE INSERT OR UPDATE）

**設計說明**：

* maintenance 的欄位限制採「列出受保護欄位」比對；若日後 facility 新增欄位，須回頭更新此 Function。
* facility 上三個 BEFORE UPDATE Trigger 依名稱字母順序執行：`check_relations` → `maintenance_limit` → `set_updated_at`，順序不影響結果。
* RLS 只負責放行 maintenance 的 UPDATE（列層級），欄位限制由本 Trigger 保證，兩者缺一不可。

**修改的權限**：三個 Function 皆已 `REVOKE ALL ... FROM PUBLIC, anon, authenticated`。

**執行的 SQL**：

1. 區塊 A：建立前檢查（同名 Function 或 Trigger 已存在即中止）。
2. 區塊 B：建立 3 個 Function、REVOKE 權限、建立 4 個 Trigger。

**測試內容**：

1. 確認 4 個 Trigger 存在。
2. 確認 Function 設定：`enforce_maintenance_facility_update`、`check_repair_record_author` 的 `prosecdef = true`，`prevent_user_id_change` 為 false，`proconfig` 皆含固定 search_path。
3. 確認 anon、authenticated 對三個 Function 皆無 EXECUTE 權限。
4. 整合行為測試（單一 DO 區塊，以 `set_config('request.jwt.claims', ...)` 模擬各身份的 `auth.uid()`，失敗自動回滾，結尾清理並檢查無殘留）：
   * maintenance：改 status 成功（含改回）；改名稱、類型、樓層、同時改 status 與名稱皆失敗，且失敗後無任何變動。
   * admin 可改設施名稱；無身份（SQL Editor）操作不受限。
   * comment：user_id 不可改；內容可改；updated_at 更新、created_at 不變、偽造的 updated_at 被覆蓋；同一使用者可對同一設施重複評論。
   * repair_record：student、admin 不可建立；maintenance 可建立；user_id 改成另一位 maintenance 或非 maintenance 皆失敗；內容可改；updated_at 更新、created_at 不變、偽造被覆蓋。
   * **補測 CASCADE**：刪一般設施、刪廁所本體（含單間）、刪樓層、刪大樓，facility、comment、repair_record 皆不殘留。
   * 結尾清理測試資料並檢查無殘留（facility、building、app_user、auth.users）。

**測試結果**：驗證 1～4 全部通過（驗證 4 輸出 `ALL PASSED`）。

**已補完先前延後的測試**：comment、repair_record 的 updated_at 行為；comment、repair_record 隨設施刪除的 CASCADE（含單間 facility、刪廁所本體、刪樓層、刪大樓）。

### 第十一次：Views（開發順序第 5 步）

**開發階段**：Views，本次完成 `facility_details` 與 `public_user_info`。

**開發項目**：依 SUPABASE_SQL_GUIDE 第 8 節，建立設施查詢用 View 與作者公開資訊 View，並設定權限。

**新增檔案**：無（直接於 Supabase SQL Editor 執行）。

**修改檔案**：DEVELOPMENT_LOG.md。

**新增資料庫物件**：

* View：`public.facility_details`
  * `WITH (security_invoker = true)`，以呼叫者身份讀底層資料表，RLS 照常生效。
  * 以 facility 為主，INNER JOIN floor、building，LEFT JOIN bathroom_stall 及所屬廁所本體（facility）。
  * 17 欄：facility_id、facility_name、facility_type、status、building_id、building_name、floor_id、floor_number、stall_id、stall_name、stall_number、bathroom_id、bathroom_name、accessible、male、female、all_gender。
  * 非單間設施（含廁所本體、電梯等）的單間欄位為 NULL。
  * 不含 effective_status。
* View：`public.public_user_info`（RLS_GUIDE 14.2 唯一例外）
  * 只含 user_id、name、role 三欄，不含 identity_code。
  * 以兩個 EXISTS（comment.user_id、repair_record.user_id）過濾，只包含已發言者；由既有索引支援。
  * **不使用 security_invoker**，以擁有者權限執行；擁有者明確設為 `postgres`（`ALTER VIEW ... OWNER TO postgres`）。
  * 額外加 `WITH (security_barrier = true)`：ERD 未規定的防禦性設定，避免帶副作用的函式在 EXISTS 過濾前看到未發言者的列；不改變欄位及列範圍。

**修改的權限**：

* 兩個 View 皆先 `REVOKE ALL ... FROM PUBLIC, anon, authenticated`，再只對 anon、authenticated 授予 SELECT；未授予 INSERT、UPDATE、DELETE。

**設計決策**：

* `public_user_info` 擁有者採 `postgres`（Supabase 常用擁有者，已繞過 `app_user` RLS）。若日後改用專屬低權限角色，該角色因不繞過 RLS，需另建 Policy，複雜度較高；目前不改。
* Supabase Security Advisor 可能對 `public_user_info` 提示 "Security Definer View"，為預期內的例外，不需修正。

**執行的 SQL**：

1. 區塊 A：建立前檢查（同名 View 已存在即中止）。
2. 區塊 B：建立 2 個 View、設定擁有者、REVOKE／GRANT 權限。

**測試內容**：

1. 確認欄位：`facility_details` 17 欄、無 effective_status；`public_user_info` 3 欄、無 identity_code。
2. 確認 View 選項與擁有者：`facility_details` 含 `security_invoker=true`；`public_user_info` 只有 `security_barrier=true`、不含 security_invoker，擁有者為 postgres。
3. 確認權限：anon、authenticated 僅有 SELECT，INSERT、UPDATE、DELETE 皆為 false。
4. 整合行為測試（單一 DO 區塊，失敗自動回滾，結尾清理並檢查無殘留）：
   * `facility_details`：單間列帶出所屬廁所名稱與屬性；廁所本體與電梯的單間欄位為 NULL；位置欄位正確。
   * `public_user_info`（以 `SET LOCAL ROLE anon`、`authenticated` 實測）：已發言的 student、maintenance 出現，從未發言者不在；查詢 identity_code 失敗；INSERT、UPDATE、DELETE 皆失敗。
   * anon 直接讀 `app_user` 讀不到任何列（RLS 權限收斂後改為 permission denied，見第十二次）。
   * 從未發言者發表第一則評論後出現在 View；改名後 View 顯示新姓名。

**測試結果**：驗證 1～4 全部通過（驗證 4 輸出 `ALL PASSED`）。

### 第十二次：RLS Policy（開發順序第 6 步）

**開發階段**：RLS Policy，本次完成輔助 Function、資料表權限收斂及全部 Policy。

**開發項目**：依 RLS_GUIDE 第 2.1、4～13 節，建立身份判斷輔助 Function、資料表層級最小授權、35 條 Policy，並以 anon 及各身份實測。

**新增檔案**：無（直接於 Supabase SQL Editor 執行）。

**修改檔案**：DEVELOPMENT_LOG.md。

**新增資料庫物件**：

* Function（皆 SECURITY DEFINER、STABLE、固定 `SET search_path = ''`，REVOKE PUBLIC、anon 後只授予 authenticated EXECUTE）：
  * `public.current_app_role()`：以 `auth.uid()` 查 `app_user.role`。
  * `public.is_admin()`：role 是否為 admin。
  * `public.is_maintenance()`：role 是否為 maintenance。
* Policy（共 35 條，皆以 `(SELECT auth.uid())`、`(SELECT public.is_xxx())` 寫法，UPDATE 皆同時設定 USING 與 WITH CHECK）：
  * app_user（2）：`app_user_select_own`、`app_user_update_own`。無 INSERT、DELETE Policy。
  * student／faculty／admin／maintenance（各 1）：`xxx_select_own`。無寫入 Policy。
  * building（4）、floor（4）、bathroom（4）、bathroom_stall（4）：公開 SELECT；INSERT、UPDATE、DELETE 僅 admin。
  * facility（5）：公開 SELECT；INSERT、DELETE 僅 admin；UPDATE 有 `facility_update_admin` 與 `facility_update_maintenance` 兩條（maintenance 列層級放行，欄位由 Trigger 限制）。
  * comment（4）：公開 SELECT；INSERT 要求 `user_id = auth.uid()`；UPDATE、DELETE 僅作者本人。
  * repair_record（4）：公開 SELECT；INSERT 要求 `user_id = auth.uid()` 且為 maintenance；UPDATE 要求作者本人且為 maintenance；DELETE 僅作者本人。

**設計決策（RLS_GUIDE 未規定，經使用者確認採用）**：

* 資料表層級權限收斂（防禦性）：12 張資料表先 `REVOKE ALL FROM PUBLIC, anon, authenticated`，再最小授權。
  * anon：僅 building、floor、facility、bathroom、bathroom_stall、comment、repair_record 的 SELECT。
  * authenticated：app_user 只有 SELECT 與 `UPDATE (name, identity_code)`（欄位層級，`role`、`user_id`、時間欄位無 UPDATE 權限）；身份子表只有 SELECT；公開資料表有 SELECT、INSERT、UPDATE、DELETE（實際由 Policy 決定）。
  * 效果：anon 讀 `app_user`、身份子表為 permission denied；TEST_PLAN 3.3「失敗或無資料」兩者皆符合。
  * 不影響 `public_user_info`（以擁有者執行）、SECURITY DEFINER Trigger Function、CASCADE（RI 動作以資料表擁有者執行）。
* 維修紀錄新增為雙層防線：非 maintenance 會先被 `check_repair_record_author` Trigger 擋下（BEFORE Trigger 先於 RLS WITH CHECK），RLS 的 `is_maintenance()` 為第二層。

**執行的 SQL**：

1. 區塊 A：建立前檢查（同名 Function 或任何既有 Policy 即中止）。
2. 區塊 B：建立 3 個輔助 Function 及權限。
3. 區塊 C：資料表層級權限收斂。
4. 區塊 D：建立 35 條 Policy。

**測試內容**：

1. 確認 Policy 共 35 條，每表數量正確。
2. 確認 12 張資料表仍啟用 RLS。
3. 確認輔助 Function 設定及權限（authenticated 可執行、anon 不可）。
4. 確認資料表權限矩陣及 `app_user` 欄位層級權限。
5. 整合測試（單一 DO 區塊，以 `SET LOCAL ROLE` ＋ 模擬 JWT 切換身份，逐案比對 ok／zero／deny／cnt 四種預期，失敗自動回滾，結尾清理並檢查無殘留）：
   * anon：可讀公開資料、`facility_details`、`public_user_info`；讀 `app_user`、身份子表失敗；所有寫入失敗；無法呼叫 `is_admin()`。
   * student／faculty：`app_user` 只看得到自己；他人 identity_code 無法取得；可改自己的姓名及編碼，改 role、user_id 失敗，改成他人編碼失敗；可新增、重複新增自己的評論，以他人 user_id 新增失敗；改刪他人評論影響 0 列；不可新增維修紀錄；設施、大樓、樓層、單間的寫入皆失敗或影響 0 列。
   * maintenance：改 status 成功（含改回）；改名稱、類型、樓層、同時改 status 與名稱皆被 Trigger 擋下（以錯誤訊息確認是 Trigger 而非 RLS）；不可新增、刪除設施，改刪單間影響 0 列；可新增、修改、刪除自己的維修紀錄，以他人 user_id 新增失敗，改刪他人紀錄影響 0 列，改 user_id 失敗。
   * admin：新增、修改、刪除大樓、樓層、設施、單間成功；不可新增維修紀錄；改刪他人評論、維修紀錄影響 0 列；改自己的 role 失敗。
   * **admin 刪除廁所本體、刪除大樓**：`delete_stall_facility()` 與 CASCADE 不被 RLS 阻擋，facility、bathroom、bathroom_stall、comment、repair_record 皆無孤立資料。
   * 失敗的越權操作不留下任何變動；結尾清理並檢查無殘留。

**測試結果**：驗證 1～5 全部通過（驗證 5 輸出 `ALL PASSED`）。

**已補完先前延後的測試**：

* maintenance 的 UPDATE 被 RLS 放行、非 status 欄位被 Trigger 擋下。
* admin 刪除設施時 `delete_stall_facility()` 不被 RLS 阻擋，含刪廁所本體與刪大樓 CASCADE。
* comment、repair_record 只能改刪自己的。
* `facility_details` 在 anon 與各身份下回傳正確結果。
* `public_user_info` 在 RLS 建立後仍正常運作。

**尚未解決的問題**：

* 本階段測試為 `SET ROLE` ＋ 模擬 JWT，**不是真實 PostgREST／Auth Session**。前端整合階段須以真實登入、真實 API 呼叫再測一次（TEST_PLAN 第 12 節）。
* **前端必須檢查影響列數**：UPDATE／DELETE 被 RLS 擋下時不報錯、只影響 0 列。前端在修改、刪除後須以 `.select()` 確認回傳列數，不能只看有無 error，否則會把「無權限」誤顯示為成功（REACT_FRONTEND_GUIDE 第 14、16 節的「刪除失敗不可顯示為成功」依賴此點）。
* 直接 INSERT auth.users 僅驗證 Trigger 邏輯，不等於 Supabase Auth API 的完整註冊流程；前端整合階段需再做真實註冊測試。
* 註冊時身份編碼重複的錯誤辨識方式，見第 5 節「前端階段待決策」。
* 文件章節引用小錯誤（不影響內容）：ERD.md、DATABASE_SPECIFICATION.md、SUPABASE_SQL_GUIDE.md 8.2 引用的「RLS_GUIDE 第 15 節」實際為第 14.2 節，可於日後文件整理時修正。
* 文件待同步：SUPABASE_SQL_GUIDE 6.7 與第 7 節 Trigger 表仍寫「facility BEFORE DELETE」，實作為 bathroom_stall AFTER DELETE，建議日後文件整理時一併修正，並補上 `check_facility_relations` 對 facility_type 的檢查。
* 文件待補充：SUPABASE_SQL_GUIDE 8.2 可註明 `public_user_info` 額外使用 `security_barrier = true`；RLS_GUIDE 可補充資料表層級權限收斂（REVOKE／GRANT 及 `app_user` 欄位層級 UPDATE）。
* RLS_GUIDE 第 8 節提及 BEFORE DELETE Trigger，待同步為 bathroom_stall AFTER DELETE。

**下一步**：開發順序第 7 步：建立 React 專案。

## 8. 文件對齊進度

| 文件 | 狀態 |
| --- | --- |
| ERD.md | 已完成 v3 |
| DATABASE_SPECIFICATION.md | 已完成（刪除廁所本體的 Trigger 位置待同步） |
| PROJECT_SPECIFICATION.md | 已完成 |
| SUPABASE_SQL_GUIDE.md | 已完成（6.7、第 7 節 Trigger 表待同步；8.2 待註明 security_barrier） |
| RLS_GUIDE.md | 已完成（第 8 節 BEFORE DELETE Trigger 待同步；資料表層級權限收斂待補充） |
| REACT_FRONTEND_GUIDE.md | 已完成 |
| TEST_PLAN.md | 已完成 |
| PROJECT_INSTRUCTIONS.md | 已完成 |
| DEVELOPMENT_LOG.md | 已更新至 RLS Policy 完成 |
| STORAGE_GUIDE.md | 已刪除（不實作） |

## 9. 實作階段注意事項

進入實作時需特別留意：

1. **CASCADE 與 Trigger**：已於模組 3、4 及 RLS 階段（以 admin 身份）實測，單間 facility、comment、repair_record 不殘留。
2. **Trigger 與 RLS**：`delete_stall_facility()` 為 SECURITY DEFINER 並固定 search_path，已實測不被 RLS 阻擋。
3. **maintenance 欄位限制**：RLS 負責放行列，Trigger 負責欄位，兩者缺一不可；已實測。
4. **public_user_info**：擁有者 postgres、只對 anon／authenticated 授予 SELECT、anon 無法取得 identity_code、從未發言者不在 View 內、發言後出現；RLS 建立後仍正常。
5. **public_user_info 效能**：EXISTS 子查詢依賴 `comment.user_id`、`repair_record.user_id` 索引（已建立）。
6. **facility_details**：使用 security_invoker；RLS 建立後 anon 與各身份皆可正確讀取。
7. **SECURITY DEFINER Function**：必須固定 search_path 並限制可呼叫對象。
8. **前端容錯**：剛發表第一則評論或建立第一筆維修紀錄時，public_user_info 可能尚無該作者資料，前端不可因此報錯（暫時顯示為「使用者」）。
9. **未來新增功能**：若日後新增其他需顯示作者的功能，須重新評估 public_user_info 的過濾條件。
10. **名稱檢查**：SQL 及前端不得使用舊名稱（profiles、restroom、repair_record_images、repair_image、image_path、original_status、effective_status）。
11. **保留字命名**：`floor`、`comment`、`admin` 與 PostgreSQL 內建函式或關鍵字相近，撰寫 Function、Trigger、View、Policy 時一律加 `public.` 前綴，必要時加雙引號。
12. **now() 為交易開始時間**：同一交易內多次 UPDATE 的 updated_at 相同，屬 PostgreSQL 預設行為。測試 updated_at 時必須以舊時間建立資料做對照，並在交易內執行後 ROLLBACK。
13. **Trigger 函式的權限慣例**：Trigger Function 一律 `REVOKE ALL ... FROM PUBLIC, anon, authenticated`，並固定 search_path；需要讀寫其他資料表的 Function 另行評估是否使用 SECURITY DEFINER。
14. **auth.users 測試方式**：在 SQL Editor 直接 INSERT auth.users 只用於驗證 Trigger 邏輯，測試帳號 Email 一律使用 `@example.test` 並於測試結束清除；真實註冊流程於前端整合時再測。
15. **註冊失敗的錯誤訊息**：Auth API 可能將 Trigger 例外轉成通用錯誤，前端錯誤處理設計見第 5 節「前端階段待決策」。
16. **廁所本體換樓層限制**：已有單間的本體無法直接換樓層；前端行政管理頁面不應提供此操作，或需提示須刪除重建。
17. **facility_type 鎖定**：廁所本體與單間的 facility_type 不可改為非 bathroom，前端編輯設施時，對廁所類設施應鎖定類型欄位。
18. **模擬身份測試方式**：在 SQL Editor 以 `set_config('request.jwt.claims', json_build_object('sub', <uuid>)::text, true)` 搭配 `SET LOCAL ROLE` 模擬身份，僅供資料庫層驗證；真實 Session 須於前端整合階段測試。
19. **facility 新增欄位時**：須同步更新 `enforce_maintenance_facility_update()` 的受保護欄位清單。
20. **RLS 影響列數**：UPDATE／DELETE 被 RLS 擋下時回傳成功但影響 0 列。前端所有修改、刪除操作必須檢查影響列數（例如 `.select()` 回傳是否為空），空陣列視為失敗並顯示權限不足，不可顯示成功。
21. **app_user 欄位層級權限**：authenticated 只能更新 `name`、`identity_code`；前端更新個人資料時只送這兩個欄位，送出其他欄位會得到 permission denied。
22. **app_user 讀取**：前端只能讀自己的列（`user_id = auth.uid()`）；他人資訊一律查 `public_user_info`，不得直接查詢 `app_user`。
23. **輔助 Function 不開放 anon**：`is_admin()`、`is_maintenance()`、`current_app_role()` 只授予 authenticated；前端不需直接呼叫，角色由讀取自己的 `app_user.role` 取得。

## 10. 下一步

1. 進入開發順序第 7 步：**建立 React 專案**。
   * 依 REACT_FRONTEND_GUIDE 第 17、18 節規劃專案結構，先說明需要的額外套件（如路由、建置工具）之用途與必要性，經確認後再安裝。
   * 設定集中的 Supabase Client，環境變數只使用 Project URL 與 publishable（anon）key，不得出現 service_role key。
   * 先建立專案骨架、Supabase Client、Auth Session 管理；完成後測試連線（以 anon 讀取 `building`、`facility_details`）。
   * 一次專注一個模組，不在未確認時大量產生程式碼。
2. 之後依 REACT_FRONTEND_GUIDE 第 18 節順序進行：首頁 → 註冊及登入 → 個人資料 → 設施查詢 → 設施詳細頁 → 評論 → 維修紀錄 → 行政管理 → 整合測試。
3. 前端整合階段須以真實登入再測 RLS（TEST_PLAN 第 12 節），並處理第 5 節「前端階段待決策」與第 9 節第 20 點的影響列數檢查。
4. 每完成一個模組，更新本文件。