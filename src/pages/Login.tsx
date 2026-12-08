import { FormEvent, useState } from "react";
import { supabase } from "../supabaseClient";
import { useAction } from "../lib/hooks";
import { Link, navigate } from "../lib/router";
import { Msg } from "../components/ui";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const act = useAction();

  function submit(e: FormEvent) {
    e.preventDefault();
    act.run(async () => {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      navigate("/");
    });
  }

  return (
    <div>
      <h1>登入</h1>
      <form className="card form" onSubmit={submit}>
        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          密碼
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <Msg error={act.error} />
        <button disabled={act.busy}>{act.busy ? "登入中…" : "登入"}</button>
      </form>
      <p>
        還沒有帳號？<Link to="/register">註冊</Link>
      </p>
    </div>
  );
}
