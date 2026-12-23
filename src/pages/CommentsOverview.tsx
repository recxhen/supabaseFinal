import { Link } from "../lib/router";
import { useQuery } from "../lib/hooks";
import { listAllComments } from "../data/api";
import { fmt } from "../lib/errors";
import { AuthorName, Loading, Stars } from "../components/ui";

export default function CommentsOverview() {
  const q = useQuery(listAllComments, []);
  return (
    <div>
      <h1>評論評分</h1>
      <Loading loading={q.loading && !q.data} error={q.error} />
      {q.data && (
        <>
          <p className="muted">共 {q.data.comments.length} 筆。登入後可在設施頁面發表評論。</p>
          {q.data.comments.length === 0 && <p>目前沒有評論。</p>}
          <div className="tablewrap">
            <table>
              <thead>
                <tr><th>使用者</th><th>設施</th><th>評分</th><th>評論</th><th>時間</th></tr>
              </thead>
              <tbody>
                {q.data.comments.map((c) => {
                  const f = q.data!.facilities.get(c.facility_id);
                  return (
                    <tr key={c.review_id}>
                      <td><AuthorName id={c.user_id} authors={q.data!.authors} /></td>
                      <td>
                        <Link to={`/facilities/${c.facility_id}`}>
                          {f ? `${f.building_name} ${f.floor_number} 樓 ${f.facility_name}` : `設施 #${c.facility_id}`}
                        </Link>
                      </td>
                      <td><Stars score={c.score} /></td>
                      <td>{c.review_text ?? ""}</td>
                      <td>{fmt(c.created_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
