import { FormEvent, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useAction, useQuery } from "../lib/hooks";
import { Link } from "../lib/router";
import {
  addBuilding, addFacility, addFloor, deleteBuilding, deleteFacility, deleteFloor,
  listBuildings, listFacilityDetails, listFloors, renameBuilding, updateFacility,
  updateFloor, updateStall, NewFacility,
} from "../data/api";
import { Loading, Msg, Section, StatusBadge, floorLabel, stallAttrs } from "../components/ui";
import { FacilityDetail, Status, STATUS_LABEL, TYPE_LABEL } from "../types";

type Tab = "building" | "floor" | "facility";

export default function Admin() {
  const { user, profile } = useAuth();
  const [tab, setTab] = useState<Tab>("building");
  if (!user) return <p>請先 <Link to="/login">登入</Link>。</p>;
  if (profile?.role !== "admin") return <p className="error">只有行政人員（admin）可以使用此頁面。</p>;
  return (
    <div>
      <h1>行政管理</h1>
      <div className="tabs">
        <button disabled={tab === "building"} onClick={() => setTab("building")}>大樓</button>
        <button disabled={tab === "floor"} onClick={() => setTab("floor")}>樓層</button>
        <button disabled={tab === "facility"} onClick={() => setTab("facility")}>設施</button>
      </div>
      {tab === "building" && <Buildings />}
      {tab === "floor" && <Floors />}
      {tab === "facility" && <Facilities />}
    </div>
  );
}

/* ---------------- 大樓 ---------------- */
function Buildings() {
  const q = useQuery(listBuildings, []);
  const act = useAction();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [eName, setEName] = useState("");

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    if (await act.run(() => addBuilding(name), "已新增大樓")) { setName(""); q.reload(); }
  }
  async function save(id: number) {
    if (!eName.trim()) return;
    if (await act.run(() => renameBuilding(id, eName), "已更新大樓")) { setEditing(null); q.reload(); }
  }
  async function remove(id: number, n: string) {
    if (!window.confirm(`刪除大樓「${n}」？\n其下所有樓層、設施（含廁所及單間）及相關評論、維修紀錄都會一併刪除，此操作無法復原。`)) return;
    if (await act.run(() => deleteBuilding(id), "已刪除大樓")) q.reload();
  }

  return (
    <Section title="大樓管理">
      <form className="inline" onSubmit={add}>
        <input placeholder="大樓名稱" maxLength={50} value={name} onChange={(e) => setName(e.target.value)} />
        <button disabled={act.busy}>新增大樓</button>
      </form>
      <Msg error={act.error} ok={act.msg} />
      <Loading loading={q.loading && !q.data} error={q.error} />
      {q.data?.map((b) => (
        <div className="item" key={b.building_id}>
          {editing === b.building_id ? (
            <div className="inline">
              <input maxLength={50} value={eName} onChange={(e) => setEName(e.target.value)} />
              <button disabled={act.busy} onClick={() => save(b.building_id)}>儲存</button>
              <button onClick={() => setEditing(null)}>取消</button>
            </div>
          ) : (
            <div className="inline">
              <strong>{b.building_name}</strong>
              <button onClick={() => { setEditing(b.building_id); setEName(b.building_name); }}>修改</button>
              <button disabled={act.busy} onClick={() => remove(b.building_id, b.building_name)}>刪除</button>
            </div>
          )}
        </div>
      ))}
    </Section>
  );
}

/* ---------------- 樓層 ---------------- */
function Floors() {
  const buildings = useQuery(listBuildings, []);
  const [b, setB] = useState("");
  const q = useQuery(() => (b ? listFloors(Number(b)) : Promise.resolve([])), [b]);
  const act = useAction();
  const [num, setNum] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [eNum, setENum] = useState("");

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!b || num.trim() === "" || !Number.isInteger(Number(num))) return;
    if (await act.run(() => addFloor(Number(b), Number(num)), "已新增樓層")) { setNum(""); q.reload(); }
  }
  async function save(id: number) {
    if (eNum.trim() === "" || !Number.isInteger(Number(eNum))) return;
    if (await act.run(() => updateFloor(id, Number(eNum)), "已更新樓層")) { setEditing(null); q.reload(); }
  }
  async function remove(id: number, n: number) {
    if (!window.confirm(`刪除 ${floorLabel(n)}？\n其下所有設施（含廁所及單間）及相關評論、維修紀錄都會一併刪除，此操作無法復原。`)) return;
    if (await act.run(() => deleteFloor(id), "已刪除樓層")) q.reload();
  }

  return (
    <Section title="樓層管理">
      <label>
        大樓
        <select value={b} onChange={(e) => setB(e.target.value)}>
          <option value="">請選擇大樓</option>
          {buildings.data?.map((x) => <option key={x.building_id} value={x.building_id}>{x.building_name}</option>)}
        </select>
      </label>
      {b && (
        <form className="inline" onSubmit={add}>
          <input type="number" step={1} placeholder="樓層數字" value={num} onChange={(e) => setNum(e.target.value)} />
          <button disabled={act.busy}>新增樓層</button>
        </form>
      )}
      <Msg error={act.error} ok={act.msg} />
      {b && <Loading loading={q.loading && !q.data} error={q.error} />}
      {b && q.data?.map((f) => (
        <div className="item" key={f.floor_id}>
          {editing === f.floor_id ? (
            <div className="inline">
              <input type="number" step={1} value={eNum} onChange={(e) => setENum(e.target.value)} />
              <button disabled={act.busy} onClick={() => save(f.floor_id)}>儲存</button>
              <button onClick={() => setEditing(null)}>取消</button>
            </div>
          ) : (
            <div className="inline">
              <strong>{floorLabel(f.floor_number)}</strong>
              <button onClick={() => { setEditing(f.floor_id); setENum(String(f.floor_number)); }}>修改</button>
              <button disabled={act.busy} onClick={() => remove(f.floor_id, f.floor_number)}>刪除</button>
            </div>
          )}
        </div>
      ))}
    </Section>
  );
}

/* ---------------- 設施 ---------------- */
type Kind = NewFacility["kind"];

function Facilities() {
  const buildings = useQuery(listBuildings, []);
  const [b, setB] = useState("");
  const [fl, setFl] = useState("");
  const floors = useQuery(() => (b ? listFloors(Number(b)) : Promise.resolve([])), [b]);
  const list = useQuery(
    () => (fl ? listFacilityDetails({ floorId: Number(fl) }) : Promise.resolve([] as FacilityDetail[])),
    [fl]
  );
  const act = useAction();

  // 新增表單
  const [kind, setKind] = useState<Kind>("elevator");
  const [name, setName] = useState("");
  const [status, setStatus] = useState<Status>("available");
  const [bathroomId, setBathroomId] = useState("");
  const [stallName, setStallName] = useState("");
  const [stallNumber, setStallNumber] = useState("");
  const [flags, setFlags] = useState({ accessible: false, male: false, female: false, all_gender: false });

  // 編輯
  const [editing, setEditing] = useState<number | null>(null);
  const [eName, setEName] = useState("");
  const [eStatus, setEStatus] = useState<Status>("available");
  const [eStallName, setEStallName] = useState("");
  const [eStallNumber, setEStallNumber] = useState("");
  const [eFlags, setEFlags] = useState({ accessible: false, male: false, female: false, all_gender: false });

  const bodies = (list.data ?? []).filter((x) => x.facility_type === "bathroom" && x.stall_id === null);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!fl || !name.trim()) return;
    if (kind === "stall" && (!bathroomId || !stallName.trim() || !Number.isInteger(Number(stallNumber)) || stallNumber === "")) {
      return act.run(async () => { throw new Error("單間需選擇所屬廁所，並填寫單間名稱與數字編號"); });
    }
    const ok = await act.run(
      () =>
        addFacility({
          floorId: Number(fl), name, status, kind,
          bathroomId: bathroomId ? Number(bathroomId) : undefined,
          stallName, stallNumber: Number(stallNumber),
          accessible: flags.accessible, male: flags.male, female: flags.female, allGender: flags.all_gender,
        }),
      "已新增設施"
    );
    if (ok) { setName(""); setStallName(""); setStallNumber(""); list.reload(); }
  }

  function startEdit(f: FacilityDetail) {
    setEditing(f.facility_id);
    setEName(f.facility_name);
    setEStatus(f.status);
    setEStallName(f.stall_name ?? "");
    setEStallNumber(f.stall_number === null ? "" : String(f.stall_number));
    setEFlags({
      accessible: !!f.accessible, male: !!f.male, female: !!f.female, all_gender: !!f.all_gender,
    });
  }

  async function save(f: FacilityDetail) {
    if (!eName.trim()) return;
    const ok = await act.run(async () => {
      await updateFacility(f.facility_id, eName, eStatus);
      if (f.stall_id !== null) {
        if (!eStallName.trim() || eStallNumber === "" || !Number.isInteger(Number(eStallNumber))) {
          throw new Error("單間名稱與數字編號必填");
        }
        await updateStall(f.stall_id, { stall_name: eStallName, stall_number: Number(eStallNumber), ...eFlags });
      }
    }, "已更新設施");
    if (ok) { setEditing(null); list.reload(); }
  }

  async function remove(f: FacilityDetail) {
    const isBody = f.facility_type === "bathroom" && f.stall_id === null;
    const msg = isBody
      ? `刪除廁所「${f.facility_name}」？\n其所有單間及單間的評論、維修紀錄也會一併刪除，此操作無法復原。`
      : `刪除設施「${f.facility_name}」？\n相關評論及維修紀錄會一併刪除，此操作無法復原。`;
    if (!window.confirm(msg)) return;
    if (await act.run(() => deleteFacility(f.facility_id), "已刪除設施")) list.reload();
  }

  const flagBoxes = (v: typeof flags, set: (x: typeof flags) => void) => (
    <span className="flags">
      {([["accessible", "無障礙"], ["male", "男"], ["female", "女"], ["all_gender", "性別友善"]] as const).map(([k, l]) => (
        <label key={k} className="check">
          <input type="checkbox" checked={v[k]} onChange={(e) => set({ ...v, [k]: e.target.checked })} />
          {l}
        </label>
      ))}
    </span>
  );

  return (
    <Section title="設施管理">
      <div className="filters">
        <label>
          大樓
          <select value={b} onChange={(e) => { setB(e.target.value); setFl(""); setEditing(null); }}>
            <option value="">請選擇大樓</option>
            {buildings.data?.map((x) => <option key={x.building_id} value={x.building_id}>{x.building_name}</option>)}
          </select>
        </label>
        <label>
          樓層
          <select value={fl} disabled={!b} onChange={(e) => { setFl(e.target.value); setEditing(null); }}>
            <option value="">請選擇樓層</option>
            {floors.data?.map((x) => <option key={x.floor_id} value={x.floor_id}>{floorLabel(x.floor_number)}</option>)}
          </select>
        </label>
      </div>

      {fl && (
        <>
          <form className="card form" onSubmit={add}>
            <h3>新增設施（位於所選樓層）</h3>
            <label>
              種類
              <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                <option value="elevator">{TYPE_LABEL.elevator}</option>
                <option value="ramp">{TYPE_LABEL.ramp}</option>
                <option value="lactation">{TYPE_LABEL.lactation}</option>
                <option value="bathroom">廁所本體</option>
                <option value="stall">廁所單間</option>
              </select>
            </label>
            <label>
              設施名稱
              <input maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              使用狀態
              <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </label>
            {kind === "stall" && (
              <>
                <label>
                  所屬廁所（須在同一樓層）
                  <select value={bathroomId} onChange={(e) => setBathroomId(e.target.value)}>
                    <option value="">請選擇</option>
                    {bodies.map((x) => <option key={x.facility_id} value={x.facility_id}>{x.facility_name}</option>)}
                  </select>
                </label>
                <label>
                  單間名稱
                  <input maxLength={50} value={stallName} onChange={(e) => setStallName(e.target.value)} />
                </label>
                <label>
                  單間數字編號
                  <input type="number" step={1} value={stallNumber} onChange={(e) => setStallNumber(e.target.value)} />
                </label>
                {flagBoxes(flags, setFlags)}
              </>
            )}
            <button disabled={act.busy}>新增</button>
          </form>

          <Msg error={act.error} ok={act.msg} />
          <Loading loading={list.loading && !list.data} error={list.error} />
          {list.data?.length === 0 && <p className="muted">此樓層沒有設施。</p>}
          {list.data?.map((f) => {
            const isStall = f.stall_id !== null;
            const isBody = f.facility_type === "bathroom" && !isStall;
            return (
              <div className="item" key={f.facility_id}>
                {editing === f.facility_id ? (
                  <div className="form">
                    <label>
                      設施名稱
                      <input maxLength={100} value={eName} onChange={(e) => setEName(e.target.value)} />
                    </label>
                    <label>
                      使用狀態
                      <select value={eStatus} onChange={(e) => setEStatus(e.target.value as Status)}>
                        {(Object.keys(STATUS_LABEL) as Status[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                      </select>
                    </label>
                    <p className="muted">類型與樓層不可在此修改{f.facility_type === "bathroom" ? "（廁所類設施須維持 bathroom，換樓層請刪除後重建）" : ""}。</p>
                    {isStall && (
                      <>
                        <label>
                          單間名稱
                          <input maxLength={50} value={eStallName} onChange={(e) => setEStallName(e.target.value)} />
                        </label>
                        <label>
                          單間數字編號
                          <input type="number" step={1} value={eStallNumber} onChange={(e) => setEStallNumber(e.target.value)} />
                        </label>
                        {flagBoxes(eFlags, setEFlags)}
                      </>
                    )}
                    <div>
                      <button disabled={act.busy} onClick={() => save(f)}>儲存</button>{" "}
                      <button onClick={() => setEditing(null)}>取消</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <Link to={`/facilities/${f.facility_id}`}>{f.facility_name}</Link>{" "}
                      — {isBody ? "廁所本體" : isStall ? `單間 ${f.stall_name} (#${f.stall_number}) [${stallAttrs(f)}]，屬於 ${f.bathroom_name}` : TYPE_LABEL[f.facility_type]}{" "}
                      — <StatusBadge status={f.status} />
                    </div>
                    <div>
                      <button onClick={() => startEdit(f)}>修改</button>{" "}
                      <button disabled={act.busy} onClick={() => remove(f)}>刪除</button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </>
      )}
    </Section>
  );
}
