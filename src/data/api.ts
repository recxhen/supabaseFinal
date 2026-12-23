import { supabase } from "../supabaseClient";
import { requireRows } from "../lib/errors";
import type {
  Building,
  CommentRow,
  FacilityDetail,
  Floor,
  PublicUser,
  RepairRow,
  Status,
} from "../types";

function must<T>(res: { data: T | null; error: { message: string; code?: string } | null }): T {
  if (res.error) throw res.error;
  return res.data as T;
}

/* ---------- 讀取 ---------- */
export async function listBuildings(): Promise<Building[]> {
  return must(await supabase.from("building").select("*").order("building_name"));
}

export async function listFloors(buildingId: number): Promise<Floor[]> {
  return must(
    await supabase.from("floor").select("*").eq("building_id", buildingId).order("floor_number")
  );
}

export interface FacilityFilter {
  buildingId?: number;
  floorId?: number;
  type?: string;
  bathroomId?: number;
  onlyBodies?: boolean;
}

export async function listFacilityDetails(f: FacilityFilter): Promise<FacilityDetail[]> {
  let q = supabase
    .from("facility_details")
    .select("*")
    .order("building_id")
    .order("floor_number")
    .order("facility_name")
    .order("stall_number");
  if (f.buildingId) q = q.eq("building_id", f.buildingId);
  if (f.floorId) q = q.eq("floor_id", f.floorId);
  if (f.type) q = q.eq("facility_type", f.type);
  if (f.bathroomId) q = q.eq("bathroom_id", f.bathroomId);
  if (f.onlyBodies) q = q.is("stall_id", null);
  return must(await q) as FacilityDetail[];
}

export async function getFacilityDetail(id: number): Promise<FacilityDetail | null> {
  return must(
    await supabase.from("facility_details").select("*").eq("facility_id", id).maybeSingle()
  ) as FacilityDetail | null;
}

export async function listStalls(bathroomId: number): Promise<FacilityDetail[]> {
  return listFacilityDetails({ bathroomId });
}

export async function listComments(facilityId: number): Promise<CommentRow[]> {
  return must(
    await supabase
      .from("comment")
      .select("*")
      .eq("facility_id", facilityId)
      .order("created_at", { ascending: false })
  );
}

export async function listRepairs(facilityId: number): Promise<RepairRow[]> {
  return must(
    await supabase
      .from("repair_record")
      .select("*")
      .eq("facility_id", facilityId)
      .order("created_at", { ascending: false })
  );
}

async function facilitiesByIds(ids: number[]): Promise<Map<number, FacilityDetail>> {
  const map = new Map<number, FacilityDetail>();
  const uniq = [...new Set(ids)];
  if (uniq.length === 0) return map;
  const rows = must(
    await supabase.from("facility_details").select("*").in("facility_id", uniq)
  ) as FacilityDetail[];
  rows.forEach((r) => map.set(r.facility_id, r));
  return map;
}

/** 所有評論（含設施與作者資訊），最新在前。 */
export async function listAllComments() {
  const comments = must(
    await supabase.from("comment").select("*").order("created_at", { ascending: false })
  ) as CommentRow[];
  const [facilities, authors] = await Promise.all([
    facilitiesByIds(comments.map((c) => c.facility_id)),
    getAuthors(comments.map((c) => c.user_id)),
  ]);
  return { comments, facilities, authors };
}

export interface RepairedFacility {
  facility: FacilityDetail;
  count: number;
  latest: string;
}

/** 所有有維修紀錄的設施，依最近維修時間排序。 */
export async function listRepairedFacilities(): Promise<RepairedFacility[]> {
  const repairs = must(
    await supabase.from("repair_record").select("*").order("created_at", { ascending: false })
  ) as RepairRow[];
  const facilities = await facilitiesByIds(repairs.map((r) => r.facility_id));
  const agg = new Map<number, RepairedFacility>();
  for (const r of repairs) {
    const f = facilities.get(r.facility_id);
    if (!f) continue;
    const cur = agg.get(r.facility_id);
    if (cur) cur.count++;
    else agg.set(r.facility_id, { facility: f, count: 1, latest: r.created_at });
  }
  return [...agg.values()];
}

/** 作者資訊：只查 public_user_info；查無資料者由畫面顯示「使用者」。 */
export async function getAuthors(ids: string[]): Promise<Map<string, PublicUser>> {
  const map = new Map<string, PublicUser>();
  const uniq = [...new Set(ids)];
  if (uniq.length === 0) return map;
  const rows = must(
    await supabase.from("public_user_info").select("user_id,name,role").in("user_id", uniq)
  ) as PublicUser[];
  rows.forEach((r) => map.set(r.user_id, r));
  return map;
}

/* ---------- 評論 ---------- */
export async function addComment(userId: string, facilityId: number, score: number, text: string) {
  must(
    await supabase
      .from("comment")
      .insert({ user_id: userId, facility_id: facilityId, score, review_text: text.trim() || null })
  );
}

export async function updateComment(id: number, score: number, text: string) {
  const res = await supabase
    .from("comment")
    .update({ score, review_text: text.trim() || null })
    .eq("review_id", id)
    .select();
  requireRows(must(res));
}

export async function deleteComment(id: number) {
  requireRows(must(await supabase.from("comment").delete().eq("review_id", id).select()));
}

/* ---------- 維修紀錄 ---------- */
export async function addRepair(userId: string, facilityId: number, text: string) {
  must(
    await supabase
      .from("repair_record")
      .insert({ user_id: userId, facility_id: facilityId, record_text: text.trim() || null })
  );
}

export async function updateRepair(id: number, text: string) {
  requireRows(
    must(
      await supabase
        .from("repair_record")
        .update({ record_text: text.trim() || null })
        .eq("record_id", id)
        .select()
    )
  );
}

export async function deleteRepair(id: number) {
  requireRows(must(await supabase.from("repair_record").delete().eq("record_id", id).select()));
}

export async function setFacilityStatus(id: number, status: Status) {
  requireRows(
    must(await supabase.from("facility").update({ status }).eq("facility_id", id).select())
  );
}

/* ---------- 個人資料 ---------- */
export async function updateProfile(userId: string, name: string, identityCode: string) {
  requireRows(
    must(
      await supabase
        .from("app_user")
        .update({ name: name.trim(), identity_code: identityCode.trim() })
        .eq("user_id", userId)
        .select()
    )
  );
}

/* ---------- 行政管理 ---------- */
export async function addBuilding(name: string) {
  must(await supabase.from("building").insert({ building_name: name.trim() }));
}
export async function renameBuilding(id: number, name: string) {
  requireRows(
    must(
      await supabase
        .from("building")
        .update({ building_name: name.trim() })
        .eq("building_id", id)
        .select()
    )
  );
}
export async function deleteBuilding(id: number) {
  requireRows(must(await supabase.from("building").delete().eq("building_id", id).select()));
}

export async function addFloor(buildingId: number, floorNumber: number) {
  must(await supabase.from("floor").insert({ building_id: buildingId, floor_number: floorNumber }));
}
export async function updateFloor(id: number, floorNumber: number) {
  requireRows(
    must(
      await supabase.from("floor").update({ floor_number: floorNumber }).eq("floor_id", id).select()
    )
  );
}
export async function deleteFloor(id: number) {
  requireRows(must(await supabase.from("floor").delete().eq("floor_id", id).select()));
}

export interface NewFacility {
  floorId: number;
  name: string;
  status: Status;
  kind: "elevator" | "ramp" | "lactation" | "bathroom" | "stall";
  bathroomId?: number;
  stallName?: string;
  stallNumber?: number;
  accessible?: boolean;
  male?: boolean;
  female?: boolean;
  allGender?: boolean;
}

/** 新增設施：先建 facility，再建 bathroom／bathroom_stall；第二步失敗則清除剛建立的 facility。 */
export async function addFacility(n: NewFacility) {
  const facilityType = n.kind === "stall" ? "bathroom" : n.kind;
  const row = must(
    await supabase
      .from("facility")
      .insert({
        floor_id: n.floorId,
        facility_name: n.name.trim(),
        facility_type: facilityType,
        status: n.status,
      })
      .select("facility_id")
      .single()
  ) as { facility_id: number };

  let err: { message: string; code?: string } | null = null;
  if (n.kind === "bathroom") {
    err = (await supabase.from("bathroom").insert({ facility_id: row.facility_id })).error;
  } else if (n.kind === "stall") {
    err = (
      await supabase.from("bathroom_stall").insert({
        bathroom_id: n.bathroomId,
        facility_id: row.facility_id,
        stall_name: (n.stallName ?? "").trim(),
        stall_number: n.stallNumber,
        accessible: !!n.accessible,
        male: !!n.male,
        female: !!n.female,
        all_gender: !!n.allGender,
      })
    ).error;
  }
  if (err) {
    await supabase.from("facility").delete().eq("facility_id", row.facility_id);
    throw err;
  }
}

export async function updateFacility(id: number, name: string, status: Status) {
  requireRows(
    must(
      await supabase
        .from("facility")
        .update({ facility_name: name.trim(), status })
        .eq("facility_id", id)
        .select()
    )
  );
}

export async function updateStall(
  stallId: number,
  v: {
    stall_name: string;
    stall_number: number;
    accessible: boolean;
    male: boolean;
    female: boolean;
    all_gender: boolean;
  }
) {
  requireRows(
    must(
      await supabase
        .from("bathroom_stall")
        .update({ ...v, stall_name: v.stall_name.trim() })
        .eq("stall_id", stallId)
        .select()
    )
  );
}

/** 刪除設施（含廁所本體、單間）：一律刪 facility，由資料庫連帶處理。 */
export async function deleteFacility(id: number) {
  requireRows(must(await supabase.from("facility").delete().eq("facility_id", id).select()));
}
