import { FormEvent, useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { useAction, useQuery } from "../lib/hooks";
import { fmt } from "../lib/errors";
import { addRepair, deleteRepair, getAuthors, listRepairs, updateRepair } from "../data/api";
import { AuthorName, Loading, Msg, Section } from "./ui";

export default function RepairSection({ facilityId }: { facilityId: number }) {
  const { user, profile } = useAuth();
  const isMaint = profile?.role === "maintenance";
  const q = useQuery(async () => {
    const rows = await listRepairs(facilityId);
    const authors = await getAuthors(rows.map((r) => r.user_id));
    return { rows, authors };
  }, [facilityId]);
  const act = useAction();
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [eText, setEText] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ok = await act.run(() => addRepair(user!.id, facilityId, text), "維修紀錄已新增");
    if (ok) {
      setText("");
      q.reload();
    }
  }
  async function saveEdit(id: number) {
    const ok = await act.run(() => updateRepair(id, eText), "維修紀錄已更新");
    if (ok) {
      setEditing(null);
      q.reload();
    }
  }
  async function remove(id: number) {
    if (!window.confirm("確定刪除這筆維修紀錄？此操作無法復原。")) return;
    const ok = await act.run(() => deleteRepair(id), "維修紀錄已刪除");
    if (ok) q.reload();
  }

  return (
    <Section title="維修紀錄">
      {isMaint ? (
        <form className="form" onSubmit={submit}>
          <textarea placeholder="維修內容" value={text} onChange={(e) => setText(e.target.value)} />
          <button disabled={act.busy}>新增維修紀錄</button>
        </form>
      ) : (
        <p className="muted">只有維修人員（maintenance）可以新增維修紀錄。</p>
      )}
      <Msg error={act.error} ok={act.msg} />
      <Loading loading={q.loading && !q.data} error={q.error} />
      {q.data && q.data.rows.length === 0 && <p className="muted">目前沒有維修紀錄。</p>}
      {q.data?.rows.map((r) => (
        <div className="item" key={r.record_id}>
          <div><AuthorName id={r.user_id} authors={q.data!.authors} /></div>
          {editing === r.record_id ? (
            <div className="form">
              <textarea value={eText} onChange={(e) => setEText(e.target.value)} />
              <div>
                <button disabled={act.busy} onClick={() => saveEdit(r.record_id)}>儲存</button>{" "}
                <button type="button" onClick={() => setEditing(null)}>取消</button>
              </div>
            </div>
          ) : (
            <p>{r.record_text ?? <span className="muted">（無內容）</span>}</p>
          )}
          <div className="muted">維修時間：{fmt(r.created_at)}　修改：{fmt(r.updated_at)}</div>
          {isMaint && user?.id === r.user_id && editing !== r.record_id && (
            <div>
              <button onClick={() => { setEditing(r.record_id); setEText(r.record_text ?? ""); }}>編輯</button>{" "}
              <button disabled={act.busy} onClick={() => remove(r.record_id)}>刪除</button>
            </div>
          )}
        </div>
      ))}
    </Section>
  );
}
