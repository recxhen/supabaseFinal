import { useState } from "react";
import { Link } from "../lib/router";
import { useQuery } from "../lib/hooks";
import { listBuildings, listFacilityDetails, listFloors } from "../data/api";
import { Loading, StatusBadge, floorLabel, stallAttrs } from "../components/ui";
import { FacilityType, TYPE_LABEL } from "../types";

export default function FacilitySearch() {
  const [b, setB] = useState("");
  const [fl, setFl] = useState("");
  const [t, setT] = useState("");
  const [br, setBr] = useState("");

  // 上層條件改變時清除不適用的下層選擇
  const onBuilding = (v: string) => { setB(v); setFl(""); setBr(""); };
  const onFloor = (v: string) => { setFl(v); setBr(""); };
  const onType = (v: string) => { setT(v); setBr(""); };

  const buildings = useQuery(listBuildings, []);
  const floors = useQuery(() => (b ? listFloors(Number(b)) : Promise.resolve([])), [b]);
  const bathrooms = useQuery(
    () =>
      t === "bathroom"
        ? listFacilityDetails({
            type: "bathroom",
            onlyBodies: true,
            buildingId: b ? Number(b) : undefined,
            floorId: fl ? Number(fl) : undefined,
          })
        : Promise.resolve([]),
    [t, b, fl]
  );
  const results = useQuery(
    () =>
      listFacilityDetails({
        buildingId: b ? Number(b) : undefined,
        floorId: fl ? Number(fl) : undefined,
        type: t || undefined,
        bathroomId: br ? Number(br) : undefined,
      }),
    [b, fl, t, br]
  );

  return (
    <div>
      <h1>校園設施查詢</h1>
      <div className="card filters">
        <label>
          1. 大樓
          <select value={b} onChange={(e) => onBuilding(e.target.value)}>
            <option value="">全部</option>
            {buildings.data?.map((x) => (
              <option key={x.building_id} value={x.building_id}>{x.building_name}</option>
            ))}
          </select>
        </label>
        <label>
          2. 樓層
          <select value={fl} onChange={(e) => onFloor(e.target.value)} disabled={!b}>
            <option value="">{b ? "全部" : "請先選大樓"}</option>
            {floors.data?.map((x) => (
              <option key={x.floor_id} value={x.floor_id}>{floorLabel(x.floor_number)}</option>
            ))}
          </select>
        </label>
        <label>
          3. 設施類型
          <select value={t} onChange={(e) => onType(e.target.value)}>
            <option value="">全部</option>
            {(Object.keys(TYPE_LABEL) as FacilityType[]).map((k) => (
              <option key={k} value={k}>{TYPE_LABEL[k]}</option>
            ))}
          </select>
        </label>
        {t === "bathroom" && (
          <label>
            4. 廁所（查看其單間）
            <select value={br} onChange={(e) => setBr(e.target.value)}>
              <option value="">全部</option>
              {bathrooms.data?.map((x) => (
                <option key={x.facility_id} value={x.facility_id}>
                  {x.building_name} {floorLabel(x.floor_number)} {x.facility_name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <Loading loading={results.loading && !results.data} error={results.error} />
      {results.data && (
        <>
          <p className="muted">共 {results.data.length} 筆</p>
          {results.data.length === 0 && <p>沒有符合條件的設施。</p>}
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>設施名稱</th><th>類型</th><th>單間</th><th>單間屬性</th>
                  <th>大樓</th><th>樓層</th><th>所屬廁所</th><th>使用狀態</th>
                </tr>
              </thead>
              <tbody>
                {results.data.map((f) => (
                  <tr key={f.facility_id}>
                    <td><Link to={`/facilities/${f.facility_id}`}>{f.facility_name}</Link></td>
                    <td>{TYPE_LABEL[f.facility_type]}</td>
                    <td>{f.stall_id !== null ? `${f.stall_name} (#${f.stall_number})` : ""}</td>
                    <td>{stallAttrs(f)}</td>
                    <td>{f.building_name}</td>
                    <td>{floorLabel(f.floor_number)}</td>
                    <td>{f.bathroom_name ?? ""}</td>
                    <td><StatusBadge status={f.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
