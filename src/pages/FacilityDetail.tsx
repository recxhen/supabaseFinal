import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useAction, useQuery } from "../lib/hooks";
import { Link } from "../lib/router";
import { getFacilityDetail, listStalls, setFacilityStatus } from "../data/api";
import CommentsSection from "../components/CommentsSection";
import RepairSection from "../components/RepairSection";
import { Loading, Msg, Section, StatusBadge, floorLabel, stallAttrs } from "../components/ui";
import { Status, STATUS_LABEL, TYPE_LABEL } from "../types";

export default function FacilityDetail({ id }: { id: number }) {
  const { profile } = useAuth();
  const q = useQuery(() => getFacilityDetail(id), [id]);
  const f = q.data;
  const isBody = !!f && f.facility_type === "bathroom" && f.stall_id === null;
  const stalls = useQuery(() => (isBody ? listStalls(id) : Promise.resolve([])), [id, isBody]);
  const act = useAction();
  const [status, setStatus] = useState<Status>("available");
  useEffect(() => {
    if (f) setStatus(f.status);
  }, [f]);

  const canSetStatus = profile?.role === "maintenance" || profile?.role === "admin";

  if (q.loading && !f) return <Loading loading error="" />;
  if (q.error) return <Loading loading={false} error={q.error} />;
  if (!f) return <p>找不到此設施。<Link to="/facilities">回到查詢</Link></p>;

  return (
    <div>
      <p><Link to="/facilities">← 回到設施查詢</Link></p>
      <h1>{f.facility_name}</h1>
      <Section title="基本資料">
        <p>類型：{TYPE_LABEL[f.facility_type]}{isBody ? "（廁所本體）" : ""}</p>
        <p>位置：{f.building_name} {floorLabel(f.floor_number)}</p>
        {f.stall_id !== null && (
          <>
            <p>單間：{f.stall_name}（編號 {f.stall_number}）</p>
            <p>單間屬性：{stallAttrs(f)}</p>
            <p>所屬廁所：<Link to={`/facilities/${f.bathroom_id}`}>{f.bathroom_name}</Link></p>
          </>
        )}
        <p>使用狀態：<StatusBadge status={f.status} /></p>
        {canSetStatus && (
          <div className="form">
            <label>
              修改使用狀態
              <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
                {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                ))}
              </select>
            </label>
            <button
              disabled={act.busy || status === f.status}
              onClick={async () => {
                const ok = await act.run(() => setFacilityStatus(id, status), "使用狀態已更新");
                if (ok) q.reload();
              }}
            >
              更新狀態
            </button>
            <Msg error={act.error} ok={act.msg} />
          </div>
        )}
      </Section>

      {isBody && (
        <Section title="單間">
          <Loading loading={stalls.loading && !stalls.data} error={stalls.error} />
          {stalls.data?.length === 0 && <p className="muted">此廁所尚無單間。</p>}
          <ul>
            {stalls.data?.map((s) => (
              <li key={s.facility_id}>
                <Link to={`/facilities/${s.facility_id}`}>{s.stall_name} (#{s.stall_number})</Link>
                {" — "}{stallAttrs(s)} — <StatusBadge status={s.status} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <CommentsSection facilityId={id} />
      <RepairSection facilityId={id} />
    </div>
  );
}
