import { Link } from "../lib/router";
import { useQuery } from "../lib/hooks";
import { listRepairedFacilities } from "../data/api";
import { fmt } from "../lib/errors";
import { Loading, StatusBadge, floorLabel } from "../components/ui";
import { TYPE_LABEL } from "../types";

export default function RepairsOverview() {
  const q = useQuery(listRepairedFacilities, []);
  return (
    <div>
      <h1>維修紀錄</h1>
      <Loading loading={q.loading && !q.data} error={q.error} />
      {q.data && (
        <>
          <p className="muted">共 {q.data.length} 個設施有維修紀錄，點設施名稱查看詳細紀錄。</p>
          {q.data.length === 0 && <p>目前沒有維修紀錄。</p>}
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>設施名稱</th><th>大樓</th><th>樓層</th><th>類型</th>
                  <th>維修筆數</th><th>最近維修</th><th>使用狀態</th>
                </tr>
              </thead>
              <tbody>
                {q.data.map(({ facility: f, count, latest }) => (
                  <tr key={f.facility_id}>
                    <td><Link to={`/facilities/${f.facility_id}`}>{f.facility_name}</Link></td>
                    <td>{f.building_name}</td>
                    <td>{floorLabel(f.floor_number)}</td>
                    <td>{TYPE_LABEL[f.facility_type]}</td>
                    <td>{count}</td>
                    <td>{fmt(latest)}</td>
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
