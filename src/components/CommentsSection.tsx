import { FormEvent, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useAction, useQuery } from "../lib/hooks";
import { fmt } from "../lib/errors";
import { Link } from "../lib/router";
import { addComment, deleteComment, getAuthors, listComments, updateComment } from "../data/api";
import { AuthorName, Loading, Msg, Section, Stars } from "./ui";

export default function CommentsSection({ facilityId }: { facilityId: number }) {
  const { user } = useAuth();
  const q = useQuery(async () => {
    const comments = await listComments(facilityId);
    const authors = await getAuthors(comments.map((c) => c.user_id));
    return { comments, authors };
  }, [facilityId]);
  const act = useAction();
  const [score, setScore] = useState(5);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [eScore, setEScore] = useState(5);
  const [eText, setEText] = useState("");

  const comments = q.data?.comments ?? [];
  const avg = comments.length
    ? (comments.reduce((s, c) => s + c.score, 0) / comments.length).toFixed(1)
    : null;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await act.run(() => addComment(user!.id, facilityId, score, text), "評論已新增");
    if (ok) {
      setText("");
      setScore(5);
      q.reload();
    }
  }
  async function saveEdit(id: number) {
    const ok = await act.run(() => updateComment(id, eScore, eText), "評論已更新");
    if (ok) {
      setEditing(null);
      q.reload();
    }
  }
  async function remove(id: number) {
    if (!window.confirm("確定刪除這則評論？此操作無法復原。")) return;
    const ok = await act.run(() => deleteComment(id), "評論已刪除");
    if (ok) q.reload();
  }

  const scoreSelect = (v: number, set: (n: number) => void) => (
    <select value={v} onChange={(e) => set(Number(e.target.value))}>
      {[5, 4, 3, 2, 1].map((n) => (
        <option key={n} value={n}>{n} 分</option>
      ))}
    </select>
  );

  return (
    <Section title={`評論與評分${avg ? `（平均 ${avg} / 5，共 ${comments.length} 則）` : ""}`}>
      {user ? (
        <form className="form" onSubmit={submit}>
          <label>評分{scoreSelect(score, setScore)}</label>
          <textarea placeholder="評論內容（可留空）" value={text} onChange={(e) => setText(e.target.value)} />
          <button disabled={act.busy}>新增評論</button>
        </form>
      ) : (
        <p className="muted">請先 <Link to="/login">登入</Link> 才能發表評論。</p>
      )}
      <Msg error={act.error} ok={act.msg} />
      <Loading loading={q.loading && !q.data} error={q.error} />
      {q.data && comments.length === 0 && <p className="muted">目前沒有評論。</p>}
      {comments.map((c) => (
        <div className="item" key={c.review_id}>
          <div>
            <AuthorName id={c.user_id} authors={q.data!.authors} /> <Stars score={c.score} />
          </div>
          {editing === c.review_id ? (
            <div className="form">
              <label>評分{scoreSelect(eScore, setEScore)}</label>
              <textarea value={eText} onChange={(e) => setEText(e.target.value)} />
              <div>
                <button disabled={act.busy} onClick={() => saveEdit(c.review_id)}>儲存</button>{" "}
                <button type="button" onClick={() => setEditing(null)}>取消</button>
              </div>
            </div>
          ) : (
            <p>{c.review_text ?? <span className="muted">（無文字）</span>}</p>
          )}
          <div className="muted">
            建立：{fmt(c.created_at)}　修改：{fmt(c.updated_at)}
          </div>
          {user?.id === c.user_id && editing !== c.review_id && (
            <div>
              <button
                onClick={() => {
                  setEditing(c.review_id);
                  setEScore(c.score);
                  setEText(c.review_text ?? "");
                }}
              >
                編輯
              </button>{" "}
              <button disabled={act.busy} onClick={() => remove(c.review_id)}>刪除</button>
            </div>
          )}
        </div>
      ))}
    </Section>
  );
}
