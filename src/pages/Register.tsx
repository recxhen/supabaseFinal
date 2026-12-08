import { FormEvent, useState } from "react";
import { supabase } from "../supabaseClient";
import { useAction } from "../lib/hooks";
import { Link, navigate } from "../lib/router";
import { Msg } from "../components/ui";
import { ROLE_LABEL, Role } from "../types";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [code, setCode] = useState("");
  const [formError, setFormError] = useState("");
  const act = useAction();

  function submit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!name.trim()) return setFormError("姓名不可為空");
    if (!code.trim()) return setFormError("身份編碼不可為空");
    if (password.length < 6) return setFormError("密碼至少需要 6 個字元");
    if (password !== confirm) return setFormError("兩次輸入的密碼不一致");
    act.run(async () => {
      // name / role / identity_code 以 metadata 傳送，由資料庫 Trigger 驗證並建立 app_user
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { name: name.trim(), role, identity_code: code.trim() } },
      });
      if (error) throw error;
      navigate(data.session ? "/" : "/login");
    });
  }

  return (
    <div>
      <h1>註冊</h1>
      <form className="card form" onSubmit={submit}>
        <label>
          姓名
          <input required maxLength={50} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          密碼
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <label>
          確認密碼
          <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </label>
        <label>
          使用者身份
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]} ({r})
              </option>
            ))}
          </select>
        </label>
        <label>
          身份編碼（全域唯一，不可與任何人重複）
          <input required maxLength={50} value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        <Msg error={formError || act.error} />
        <button disabled={act.busy}>{act.busy ? "註冊中…" : "註冊"}</button>
      </form>
      <p>
        已有帳號？<Link to="/login">登入</Link>
      </p>
    </div>
  );
}
