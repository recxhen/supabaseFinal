import type { ReactNode } from "react";
import type { FacilityDetail, PublicUser, Status } from "../types";
import { ROLE_LABEL, STATUS_LABEL } from "../types";

export function StatusBadge({ status }: { status: Status }) {
  return <span className={"badge " + status}>{STATUS_LABEL[status]}</span>;
}

export function Msg({ error, ok }: { error?: string; ok?: string }) {
  if (error) return <p className="error" role="alert">{error}</p>;
  if (ok) return <p className="ok">{ok}</p>;
  return null;
}

export function Loading({ loading, error }: { loading: boolean; error: string }) {
  if (loading) return <p className="muted">載入中…</p>;
  if (error) return <p className="error" role="alert">載入失敗：{error}</p>;
  return null;
}

export function AuthorName({ id, authors }: { id: string; authors: Map<string, PublicUser> }) {
  const a = authors.get(id);
  return <strong>{a ? `${a.name}（${ROLE_LABEL[a.role]}）` : "使用者"}</strong>;
}

export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <span className="star-input" role="radiogroup" aria-label="評分">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} 分`}
          className={n <= value ? "on" : ""}
          onClick={() => onChange(n)}
        >
          {n <= value ? "★" : "☆"}
        </button>
      ))}
      <span className="muted"> {value}/5</span>
    </span>
  );
}

export function Stars({ score }: { score: number }) {
  return <span className="stars" aria-label={`${score} 分`}>{"★".repeat(score) + "☆".repeat(5 - score)} ({score}/5)</span>;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export function stallAttrs(f: FacilityDetail): string {
  if (f.stall_id === null) return "";
  const a: string[] = [];
  if (f.accessible) a.push("無障礙");
  if (f.male) a.push("男");
  if (f.female) a.push("女");
  if (f.all_gender) a.push("性別友善");
  return a.join("、") || "—";
}

export function floorLabel(n: number) {
  return `${n} 樓`;
}
