-- ============================================================
-- 1. app_user：使用者資料及身份（對應 auth.users）
-- ============================================================
CREATE TABLE public.app_user (
  user_id       uuid         NOT NULL,
  name          varchar(50)  NOT NULL,
  role          varchar(20)  NOT NULL,
  identity_code varchar(50)  NOT NULL,
  created_at    timestamptz  NOT NULL DEFAULT now(),
  updated_at    timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT app_user_pkey PRIMARY KEY (user_id),
  CONSTRAINT app_user_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES auth.users (id) ON DELETE CASCADE,
  CONSTRAINT app_user_role_check
    CHECK (role IN ('student','faculty','admin','maintenance')),
  CONSTRAINT app_user_identity_code_key UNIQUE (identity_code),
  CONSTRAINT app_user_name_not_blank CHECK (btrim(name) <> ''),
  CONSTRAINT app_user_identity_code_not_blank CHECK (btrim(identity_code) <> '')
);

-- ============================================================
-- 2. 身份子表：student / faculty / admin / maintenance
--    （由 Trigger 依 role 建立，前端不可寫入）
-- ============================================================
CREATE TABLE public.student (
  user_id uuid NOT NULL,
  CONSTRAINT student_pkey PRIMARY KEY (user_id),
  CONSTRAINT student_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.app_user (user_id) ON DELETE CASCADE
);

CREATE TABLE public.faculty (
  user_id uuid NOT NULL,
  CONSTRAINT faculty_pkey PRIMARY KEY (user_id),
  CONSTRAINT faculty_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.app_user (user_id) ON DELETE CASCADE
);

CREATE TABLE public.admin (
  user_id uuid NOT NULL,
  CONSTRAINT admin_pkey PRIMARY KEY (user_id),
  CONSTRAINT admin_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.app_user (user_id) ON DELETE CASCADE
);

CREATE TABLE public.maintenance (
  user_id uuid NOT NULL,
  CONSTRAINT maintenance_pkey PRIMARY KEY (user_id),
  CONSTRAINT maintenance_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.app_user (user_id) ON DELETE CASCADE
);

-- ============================================================
-- 3. building：大樓
-- ============================================================
CREATE TABLE public.building (
  building_id   bigint      GENERATED ALWAYS AS IDENTITY,
  building_name varchar(50) NOT NULL,
  CONSTRAINT building_pkey PRIMARY KEY (building_id)
);

-- ============================================================
-- 4. floor：樓層
-- ============================================================
CREATE TABLE public.floor (
  floor_id     bigint  GENERATED ALWAYS AS IDENTITY,
  building_id  bigint  NOT NULL,
  floor_number integer NOT NULL,
  CONSTRAINT floor_pkey PRIMARY KEY (floor_id),
  CONSTRAINT floor_building_id_fkey
    FOREIGN KEY (building_id) REFERENCES public.building (building_id) ON DELETE CASCADE,
  CONSTRAINT floor_building_id_floor_number_key UNIQUE (building_id, floor_number)
);

-- ============================================================
-- 5. facility：設施（含廁所本體及單間）
-- ============================================================
CREATE TABLE public.facility (
  facility_id   bigint       GENERATED ALWAYS AS IDENTITY,
  floor_id      bigint       NOT NULL,
  facility_name varchar(100) NOT NULL,
  facility_type varchar(20)  NOT NULL,
  status        varchar(20)  NOT NULL,
  created_at    timestamptz  NOT NULL DEFAULT now(),
  updated_at    timestamptz  NOT NULL DEFAULT now(),
  CONSTRAINT facility_pkey PRIMARY KEY (facility_id),
  CONSTRAINT facility_floor_id_fkey
    FOREIGN KEY (floor_id) REFERENCES public.floor (floor_id) ON DELETE CASCADE,
  CONSTRAINT facility_type_check
    CHECK (facility_type IN ('bathroom','elevator','ramp','lactation')),
  CONSTRAINT facility_status_check
    CHECK (status IN ('available','unavailable'))
);

-- ============================================================
-- 6. bathroom：廁所本體
-- ============================================================
CREATE TABLE public.bathroom (
  facility_id bigint NOT NULL,
  CONSTRAINT bathroom_pkey PRIMARY KEY (facility_id),
  CONSTRAINT bathroom_facility_id_fkey
    FOREIGN KEY (facility_id) REFERENCES public.facility (facility_id) ON DELETE CASCADE
);

-- ============================================================
-- 7. bathroom_stall：廁所單間
--    名稱、編號可重複，不設唯一限制
-- ============================================================
CREATE TABLE public.bathroom_stall (
  stall_id     bigint      GENERATED ALWAYS AS IDENTITY,
  bathroom_id  bigint      NOT NULL,
  facility_id  bigint      NOT NULL,
  stall_name   varchar(50) NOT NULL,
  stall_number integer     NOT NULL,
  accessible   boolean     NOT NULL DEFAULT false,
  male         boolean     NOT NULL DEFAULT false,
  female       boolean     NOT NULL DEFAULT false,
  all_gender   boolean     NOT NULL DEFAULT false,
  CONSTRAINT bathroom_stall_pkey PRIMARY KEY (stall_id),
  CONSTRAINT bathroom_stall_bathroom_id_fkey
    FOREIGN KEY (bathroom_id) REFERENCES public.bathroom (facility_id) ON DELETE CASCADE,
  CONSTRAINT bathroom_stall_facility_id_fkey
    FOREIGN KEY (facility_id) REFERENCES public.facility (facility_id) ON DELETE CASCADE,
  CONSTRAINT bathroom_stall_facility_id_key UNIQUE (facility_id)
);

-- ============================================================
-- 8. comment：評論及評分
--    不設 (user_id, facility_id) UNIQUE；user_id 不設 ON DELETE（NO ACTION）
-- ============================================================
CREATE TABLE public.comment (
  review_id   bigint      GENERATED ALWAYS AS IDENTITY,
  user_id     uuid        NOT NULL,
  facility_id bigint      NOT NULL,
  review_text text        NULL,
  score       integer     NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT comment_pkey PRIMARY KEY (review_id),
  CONSTRAINT comment_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.app_user (user_id),
  CONSTRAINT comment_facility_id_fkey
    FOREIGN KEY (facility_id) REFERENCES public.facility (facility_id) ON DELETE CASCADE,
  CONSTRAINT comment_score_check CHECK (score BETWEEN 1 AND 5)
);

-- ============================================================
-- 9. repair_record：維修紀錄
--    維修時間以 created_at 代表；不含任何圖片欄位
-- ============================================================
CREATE TABLE public.repair_record (
  record_id   bigint      GENERATED ALWAYS AS IDENTITY,
  user_id     uuid        NOT NULL,
  facility_id bigint      NOT NULL,
  record_text text        NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT repair_record_pkey PRIMARY KEY (record_id),
  CONSTRAINT repair_record_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.app_user (user_id),
  CONSTRAINT repair_record_facility_id_fkey
    FOREIGN KEY (facility_id) REFERENCES public.facility (facility_id) ON DELETE CASCADE
);

-- ============================================================
-- 索引（PK / UNIQUE 已自動建立者不重複建立）
-- ============================================================
CREATE INDEX facility_floor_id_idx          ON public.facility (floor_id);
CREATE INDEX facility_facility_type_idx     ON public.facility (facility_type);
CREATE INDEX bathroom_stall_bathroom_id_idx ON public.bathroom_stall (bathroom_id);
CREATE INDEX comment_facility_id_idx        ON public.comment (facility_id);
CREATE INDEX comment_user_id_idx            ON public.comment (user_id);          -- 支援 public_user_info 的 EXISTS
CREATE INDEX repair_record_facility_id_idx  ON public.repair_record (facility_id);
CREATE INDEX repair_record_user_id_idx      ON public.repair_record (user_id);    -- 支援 public_user_info 的 EXISTS

-- ============================================================
-- Function：修改資料時自動更新 updated_at
-- 適用：app_user、facility、comment、repair_record
-- ============================================================
CREATE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Triggers（BEFORE UPDATE）
-- ============================================================
CREATE TRIGGER trg_app_user_set_updated_at
  BEFORE UPDATE ON public.app_user
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_facility_set_updated_at
  BEFORE UPDATE ON public.facility
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_comment_set_updated_at
  BEFORE UPDATE ON public.comment
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_repair_record_set_updated_at
  BEFORE UPDATE ON public.repair_record
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- Function 1：註冊時建立 app_user
-- 來源：auth.users 的 raw_user_meta_data（name、role、identity_code）
-- user_id 只使用該次建立的 auth.users.id
-- 驗證失敗 → RAISE，整筆註冊回滾
-- ============================================================
CREATE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name       text := btrim(COALESCE(NEW.raw_user_meta_data ->> 'name', ''));
  v_role       text := btrim(COALESCE(NEW.raw_user_meta_data ->> 'role', ''));
  v_code       text := btrim(COALESCE(NEW.raw_user_meta_data ->> 'identity_code', ''));
  v_constraint text;
BEGIN
  IF v_name = '' THEN
    RAISE EXCEPTION '註冊失敗：姓名不可為空' USING ERRCODE = 'check_violation';
  END IF;

  IF v_code = '' THEN
    RAISE EXCEPTION '註冊失敗：身份編碼不可為空' USING ERRCODE = 'check_violation';
  END IF;

  IF v_role NOT IN ('student', 'faculty', 'admin', 'maintenance') THEN
    RAISE EXCEPTION '註冊失敗：身份不合法' USING ERRCODE = 'check_violation';
  END IF;

  BEGIN
    INSERT INTO public.app_user (user_id, name, role, identity_code)
    VALUES (NEW.id, v_name, v_role, v_code);
  EXCEPTION
    WHEN unique_violation THEN
      GET STACKED DIAGNOSTICS v_constraint = CONSTRAINT_NAME;
      IF v_constraint = 'app_user_identity_code_key' THEN
        RAISE EXCEPTION '註冊失敗：身份編碼已被使用' USING ERRCODE = 'unique_violation';
      END IF;
      RAISE;
  END;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Function 2：依 app_user.role 在對應身份子表建立一筆
-- ============================================================
CREATE FUNCTION public.sync_identity_table()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.role = 'student' THEN
    INSERT INTO public.student (user_id) VALUES (NEW.user_id);
  ELSIF NEW.role = 'faculty' THEN
    INSERT INTO public.faculty (user_id) VALUES (NEW.user_id);
  ELSIF NEW.role = 'admin' THEN
    INSERT INTO public.admin (user_id) VALUES (NEW.user_id);
  ELSIF NEW.role = 'maintenance' THEN
    INSERT INTO public.maintenance (user_id) VALUES (NEW.user_id);
  ELSE
    RAISE EXCEPTION '身份不合法：%', NEW.role USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.sync_identity_table() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Function 3：禁止修改 app_user.role 與 user_id
-- ============================================================
CREATE FUNCTION public.prevent_app_user_immutable_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION '身份（role）註冊後不可修改' USING ERRCODE = 'check_violation';
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'user_id 不可修改' USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.prevent_app_user_immutable_change() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER trg_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

CREATE TRIGGER trg_app_user_sync_identity
  AFTER INSERT ON public.app_user
  FOR EACH ROW EXECUTE FUNCTION public.sync_identity_table();

CREATE TRIGGER trg_app_user_protect_immutable
  BEFORE UPDATE ON public.app_user
  FOR EACH ROW EXECUTE FUNCTION public.prevent_app_user_immutable_change();

-- ============================================================
-- Function 1：廁所本體檢查
--  * 對應 facility 的 facility_type 必須為 bathroom
--  * 同一 facility 不可同時存在於 bathroom_stall
-- ============================================================
CREATE FUNCTION public.check_bathroom_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_type text;
BEGIN
  SELECT f.facility_type
    INTO v_type
  FROM public.facility f
  WHERE f.facility_id = NEW.facility_id;

  IF v_type IS DISTINCT FROM 'bathroom' THEN
    RAISE EXCEPTION '廁所本體對應的設施類型必須為 bathroom'
      USING ERRCODE = 'check_violation';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.bathroom_stall s WHERE s.facility_id = NEW.facility_id
  ) THEN
    RAISE EXCEPTION '此設施已是廁所單間，不可同時作為廁所本體'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.check_bathroom_integrity() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Function 2：廁所單間檢查（新增及修改都檢查）
--  * 單間 facility 不可等於所屬廁所本體
--  * 單間 facility 的 facility_type 必須為 bathroom
--  * 單間 facility 不可同時是廁所本體
--  * 單間 facility 的 floor_id 必須與所屬廁所本體相同
-- ============================================================
CREATE FUNCTION public.check_bathroom_stall_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_stall_type  text;
  v_stall_floor bigint;
  v_body_floor  bigint;
BEGIN
  IF NEW.facility_id = NEW.bathroom_id THEN
    RAISE EXCEPTION '單間的設施不可與所屬廁所本體是同一筆'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT f.facility_type, f.floor_id
    INTO v_stall_type, v_stall_floor
  FROM public.facility f
  WHERE f.facility_id = NEW.facility_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '單間對應的設施不存在'
      USING ERRCODE = 'check_violation';
  END IF;

  IF v_stall_type <> 'bathroom' THEN
    RAISE EXCEPTION '單間對應的設施類型必須為 bathroom'
      USING ERRCODE = 'check_violation';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.bathroom b WHERE b.facility_id = NEW.facility_id
  ) THEN
    RAISE EXCEPTION '此設施已是廁所本體，不可同時作為單間'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT f.floor_id
    INTO v_body_floor
  FROM public.facility f
  WHERE f.facility_id = NEW.bathroom_id;

  IF v_stall_floor IS DISTINCT FROM v_body_floor THEN
    RAISE EXCEPTION '單間必須與所屬廁所位於同一樓層'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.check_bathroom_stall_integrity() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Function 3：facility 修改 floor_id 或 facility_type 時的關聯檢查
--  * 本體或單間不可改成非 bathroom 類型
--  * 本體換樓層：其所有單間必須仍在同一樓層
--  * 單間換樓層：必須仍與所屬廁所本體同樓層
-- ============================================================
CREATE FUNCTION public.check_facility_relations()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_body  boolean;
  v_is_stall boolean;
BEGIN
  v_is_body := EXISTS (
    SELECT 1 FROM public.bathroom b WHERE b.facility_id = NEW.facility_id
  );
  v_is_stall := EXISTS (
    SELECT 1 FROM public.bathroom_stall s WHERE s.facility_id = NEW.facility_id
  );

  IF (v_is_body OR v_is_stall) AND NEW.facility_type <> 'bathroom' THEN
    RAISE EXCEPTION '廁所本體或單間的設施類型必須維持為 bathroom'
      USING ERRCODE = 'check_violation';
  END IF;

  IF v_is_body AND EXISTS (
    SELECT 1
    FROM public.bathroom_stall s
    JOIN public.facility sf ON sf.facility_id = s.facility_id
    WHERE s.bathroom_id = NEW.facility_id
      AND sf.floor_id <> NEW.floor_id
  ) THEN
    RAISE EXCEPTION '此廁所仍有單間位於原樓層，單間必須與廁所位於同一樓層'
      USING ERRCODE = 'check_violation';
  END IF;

  IF v_is_stall AND EXISTS (
    SELECT 1
    FROM public.bathroom_stall s
    JOIN public.facility bf ON bf.facility_id = s.bathroom_id
    WHERE s.facility_id = NEW.facility_id
      AND bf.floor_id <> NEW.floor_id
  ) THEN
    RAISE EXCEPTION '單間必須與所屬廁所位於同一樓層'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.check_facility_relations() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Function 4：bathroom_stall 資料被刪除後，一併刪除該單間自己的 facility
--  * 涵蓋：刪除廁所本體、刪除單間 facility、刪除樓層、刪除大樓、直接刪 bathroom_stall
--  * facility 已不存在時（例如由刪除 facility 觸發）DELETE 不影響任何列
--  * SECURITY DEFINER：不被呼叫者 RLS 阻擋
-- ============================================================
CREATE FUNCTION public.delete_stall_facility()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.facility WHERE facility_id = OLD.facility_id;
  RETURN NULL;
END
$$;

REVOKE ALL ON FUNCTION public.delete_stall_facility() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER trg_bathroom_check
  BEFORE INSERT OR UPDATE ON public.bathroom
  FOR EACH ROW EXECUTE FUNCTION public.check_bathroom_integrity();

CREATE TRIGGER trg_bathroom_stall_check
  BEFORE INSERT OR UPDATE ON public.bathroom_stall
  FOR EACH ROW EXECUTE FUNCTION public.check_bathroom_stall_integrity();

CREATE TRIGGER trg_facility_check_relations
  BEFORE UPDATE ON public.facility
  FOR EACH ROW
  WHEN (OLD.floor_id IS DISTINCT FROM NEW.floor_id
        OR OLD.facility_type IS DISTINCT FROM NEW.facility_type)
  EXECUTE FUNCTION public.check_facility_relations();

CREATE TRIGGER trg_bathroom_stall_delete_facility
  AFTER DELETE ON public.bathroom_stall
  FOR EACH ROW EXECUTE FUNCTION public.delete_stall_facility();

-- ============================================================
-- Function 1：maintenance 只能修改 facility.status
--  * 操作者由 auth.uid() 對應 app_user.role 取得
--  * auth.uid() 為 NULL（SQL Editor / service_role）時不限制
--  * 除 status、updated_at 外任何欄位改變即拒絕
-- ============================================================
CREATE FUNCTION public.enforce_maintenance_facility_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid  uuid := auth.uid();
  v_role text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT u.role
    INTO v_role
  FROM public.app_user u
  WHERE u.user_id = v_uid;

  IF v_role = 'maintenance' THEN
    IF NEW.facility_id   IS DISTINCT FROM OLD.facility_id
       OR NEW.floor_id      IS DISTINCT FROM OLD.floor_id
       OR NEW.facility_name IS DISTINCT FROM OLD.facility_name
       OR NEW.facility_type IS DISTINCT FROM OLD.facility_type
       OR NEW.created_at    IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION '維修人員只能修改設施的使用狀態（status）'
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.enforce_maintenance_facility_update() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Function 2：user_id 建立後不可修改
-- 適用：comment、repair_record
-- ============================================================
CREATE FUNCTION public.prevent_user_id_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'user_id 建立後不可修改'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.prevent_user_id_change() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Function 3：維修紀錄作者必須為 maintenance
-- ============================================================
CREATE FUNCTION public.check_repair_record_author()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role text;
BEGIN
  SELECT u.role
    INTO v_role
  FROM public.app_user u
  WHERE u.user_id = NEW.user_id;

  IF v_role IS DISTINCT FROM 'maintenance' THEN
    RAISE EXCEPTION '只有維修人員（maintenance）可以建立維修紀錄'
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END
$$;

REVOKE ALL ON FUNCTION public.check_repair_record_author() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- Triggers
-- ============================================================
CREATE TRIGGER trg_facility_maintenance_limit
  BEFORE UPDATE ON public.facility
  FOR EACH ROW EXECUTE FUNCTION public.enforce_maintenance_facility_update();

CREATE TRIGGER trg_comment_protect_user_id
  BEFORE UPDATE ON public.comment
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

CREATE TRIGGER trg_repair_record_protect_user_id
  BEFORE UPDATE ON public.repair_record
  FOR EACH ROW EXECUTE FUNCTION public.prevent_user_id_change();

CREATE TRIGGER trg_repair_record_check_author
  BEFORE INSERT OR UPDATE ON public.repair_record
  FOR EACH ROW EXECUTE FUNCTION public.check_repair_record_author();

-- ============================================================
-- View 1：facility_details
-- 設施查詢頁用。security_invoker：以呼叫者身份讀底層資料表，RLS 照常生效。
-- 非單間設施的單間欄位為 NULL；不含 effective_status。
-- ============================================================
CREATE VIEW public.facility_details
WITH (security_invoker = true)
AS
SELECT
  f.facility_id,
  f.facility_name,
  f.facility_type,
  f.status,
  b.building_id,
  b.building_name,
  fl.floor_id,
  fl.floor_number,
  s.stall_id,
  s.stall_name,
  s.stall_number,
  s.bathroom_id,
  bf.facility_name AS bathroom_name,
  s.accessible,
  s.male,
  s.female,
  s.all_gender
FROM public.facility f
JOIN public.floor fl   ON fl.floor_id    = f.floor_id
JOIN public.building b ON b.building_id  = fl.building_id
LEFT JOIN public.bathroom_stall s ON s.facility_id  = f.facility_id
LEFT JOIN public.facility bf      ON bf.facility_id = s.bathroom_id;

REVOKE ALL ON public.facility_details FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.facility_details TO anon, authenticated;

-- ============================================================
-- View 2：public_user_info（RLS_GUIDE 14.2 唯一例外）
-- 只含 user_id、name、role；只包含已發表評論或建立維修紀錄的使用者。
-- 不使用 security_invoker（以擁有者權限讀 app_user）。
-- security_barrier：避免帶副作用的函式在 EXISTS 過濾前看到未發言者的列。
-- ============================================================
CREATE VIEW public.public_user_info
WITH (security_barrier = true)
AS
SELECT
  u.user_id,
  u.name,
  u.role
FROM public.app_user u
WHERE EXISTS (SELECT 1 FROM public.comment c       WHERE c.user_id = u.user_id)
   OR EXISTS (SELECT 1 FROM public.repair_record r WHERE r.user_id = u.user_id);

ALTER VIEW public.public_user_info OWNER TO postgres;

REVOKE ALL ON public.public_user_info FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_user_info TO anon, authenticated;

-- ============================================================
-- 取得目前使用者的 role（單一事實來源：app_user.role）
-- SECURITY DEFINER：避免 Policy 讀 app_user 時被 app_user 的 RLS 擋住或遞迴
-- ============================================================
CREATE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT u.role::text
  FROM public.app_user u
  WHERE u.user_id = (SELECT auth.uid());
$$;

CREATE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_app_role() = 'admin', false);
$$;

CREATE FUNCTION public.is_maintenance()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(public.current_app_role() = 'maintenance', false);
$$;

REVOKE ALL ON FUNCTION public.current_app_role() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_admin()         FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_maintenance()   FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.current_app_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin()         TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_maintenance()   TO authenticated;

-- ============================================================
-- 資料表權限收斂
-- ============================================================
REVOKE ALL ON TABLE
  public.app_user, public.student, public.faculty, public.admin, public.maintenance,
  public.building, public.floor, public.facility, public.bathroom, public.bathroom_stall,
  public.comment, public.repair_record
FROM PUBLIC, anon, authenticated;

-- app_user：只能讀，且只能更新 name、identity_code（role、user_id 不在授權欄位內）
GRANT SELECT ON public.app_user TO authenticated;
GRANT UPDATE (name, identity_code) ON public.app_user TO authenticated;

-- 身份子表：只能讀（實際只看得到自己的列）
GRANT SELECT ON public.student, public.faculty, public.admin, public.maintenance TO authenticated;

-- 公開資料：所有人可讀；寫入權限只給 authenticated（實際由 Policy 決定誰可寫）
GRANT SELECT ON
  public.building, public.floor, public.facility, public.bathroom,
  public.bathroom_stall, public.comment, public.repair_record
TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON
  public.building, public.floor, public.facility, public.bathroom,
  public.bathroom_stall, public.comment, public.repair_record
TO authenticated;

-- ============================================================
-- app_user：只讀自己、只改自己；無 INSERT／DELETE Policy
-- ============================================================
CREATE POLICY app_user_select_own ON public.app_user
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY app_user_update_own ON public.app_user
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- ============================================================
-- 身份子表：只讀自己；無寫入 Policy
-- ============================================================
CREATE POLICY student_select_own ON public.student
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY faculty_select_own ON public.faculty
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY admin_select_own ON public.admin
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY maintenance_select_own ON public.maintenance
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- ============================================================
-- building
-- ============================================================
CREATE POLICY building_select_all ON public.building
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY building_insert_admin ON public.building
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY building_update_admin ON public.building
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY building_delete_admin ON public.building
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

-- ============================================================
-- floor
-- ============================================================
CREATE POLICY floor_select_all ON public.floor
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY floor_insert_admin ON public.floor
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY floor_update_admin ON public.floor
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY floor_delete_admin ON public.floor
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

-- ============================================================
-- facility
-- maintenance 的 UPDATE 在此放行（列層級），欄位限制由
-- trg_facility_maintenance_limit 保證，兩者缺一不可
-- ============================================================
CREATE POLICY facility_select_all ON public.facility
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY facility_insert_admin ON public.facility
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY facility_update_admin ON public.facility
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY facility_update_maintenance ON public.facility
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_maintenance())) WITH CHECK ((SELECT public.is_maintenance()));
CREATE POLICY facility_delete_admin ON public.facility
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

-- ============================================================
-- bathroom
-- ============================================================
CREATE POLICY bathroom_select_all ON public.bathroom
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY bathroom_insert_admin ON public.bathroom
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY bathroom_update_admin ON public.bathroom
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY bathroom_delete_admin ON public.bathroom
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

-- ============================================================
-- bathroom_stall（maintenance 無任何寫入 Policy）
-- ============================================================
CREATE POLICY bathroom_stall_select_all ON public.bathroom_stall
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY bathroom_stall_insert_admin ON public.bathroom_stall
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY bathroom_stall_update_admin ON public.bathroom_stall
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
CREATE POLICY bathroom_stall_delete_admin ON public.bathroom_stall
  FOR DELETE TO authenticated USING ((SELECT public.is_admin()));

-- ============================================================
-- comment：所有人可讀；登入者新增（user_id = 自己）；只能改刪自己的
-- ============================================================
CREATE POLICY comment_select_all ON public.comment
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY comment_insert_own ON public.comment
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY comment_update_own ON public.comment
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY comment_delete_own ON public.comment
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

-- ============================================================
-- repair_record：所有人可讀；maintenance 新增；作者本人修改、刪除
-- ============================================================
CREATE POLICY repair_record_select_all ON public.repair_record
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY repair_record_insert_maintenance ON public.repair_record
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_maintenance()));
CREATE POLICY repair_record_update_own ON public.repair_record
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()) AND (SELECT public.is_maintenance()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND (SELECT public.is_maintenance()));
CREATE POLICY repair_record_delete_own ON public.repair_record
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));