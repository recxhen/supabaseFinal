import { FormEvent, useEffect, useState } from "react";
import { supabase } from "../supabaseClient";
import { useAuth } from "../auth/AuthContext";
import { useAction } from "../lib/hooks";
import { Link } from "../lib/router";
import { updateProfile } from "../data/api";
import { Msg, Section } from "../components/ui";
import { ROLE_LABEL } from "../types";

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [pwError, setPwError] = useState("");
  const a1 = useAction();
  const a2 = useAction();
  const a3 = useAction();

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setCode(profile.identity_code);
    }
    setEmail(user?.email ?? "");
  }, [profile, user]);

  if (!user) {
    return <p>請先 <Link to="/login">登入</Link>。</p>;
  }
  if (!profile) return <p className="error">讀取不到使用者資料。</p>;

  function saveProfile(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;
    a1.run(async () => {
      await updateProfile(user!.id, name, code);
      await refreshProfile();
    }, "已儲存");
  }
  function saveEmail(e: FormEvent) {
    e.preventDefault();
    a2.run(async () => {
      const { error } = await supabase.auth.updateUser({ email: email.trim() });
      if (error) throw error;
    }, "Email 修改要求已送出");
  }
  function savePw(e: FormEvent) {
    e.preventDefault();
    setPwError("");
    if (pw.length < 6) return setPwError("密碼至少需要 6 個字元");
    if (pw !== pw2) return setPwError("兩次輸入的密碼不一致");
    a3.run(async () => {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      setPw("");
      setPw2("");
    }, "密碼已更新");
  }

  return (
    <div>
      <h1>個人資料</h1>
      <p>身份：<strong>{ROLE_LABEL[profile.role]}</strong>（註冊後不可修改）</p>
      <Section title="姓名與身份編碼">
        <form className="form" onSubmit={saveProfile}>
          <label>
            姓名
            <input required maxLength={50} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label>
            身份編碼（僅本人可見）
            <input required maxLength={50} value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          <Msg error={a1.error} ok={a1.msg} />
          <button disabled={a1.busy}>儲存</button>
        </form>
      </Section>
      <Section title="Email">
        <form className="form" onSubmit={saveEmail}>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Msg error={a2.error} ok={a2.msg} />
          <button disabled={a2.busy}>修改 Email</button>
        </form>
      </Section>
      <Section title="密碼">
        <form className="form" onSubmit={savePw}>
          <label>
            新密碼
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </label>
          <label>
            確認新密碼
            <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
          </label>
          <Msg error={pwError || a3.error} ok={a3.msg} />
          <button disabled={a3.busy}>修改密碼</button>
        </form>
      </Section>
    </div>
  );
}
