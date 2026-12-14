import { useAuth } from "../auth/AuthContext";
import { Link } from "../lib/router";
import { ROLE_LABEL } from "../types";

export default function Home() {
  const { user, profile } = useAuth();
  return (
    <div>
      <div className="card hero">
        <h1>校園設施管理平台</h1>
        <p>查詢校園設施的位置、使用狀態、評論評分與維修紀錄。未登入也可以查詢。</p>
      </div>
      <div className="features">
        <div className="card c1">
          <h2>
            <Link to="/facilities">🏫 校園設施查詢</Link>
          </h2>
          <p className="muted">依大樓、樓層、設施類型逐層查詢。</p>
        </div>
        <div className="card c2">
          <h2>💬 評論評分</h2>
          <p className="muted">登入後可對設施發表評論與評分。</p>
        </div>
        <div className="card c3">
          <h2>🛠️ 維修紀錄</h2>
          <p className="muted">查看設施的維修歷史與目前狀態。</p>
        </div>
      </div>
      {user ? (
        <div className="card">
          <p>
            已登入：<strong>{profile?.name ?? user.email}</strong>
            {profile && `（${ROLE_LABEL[profile.role]}）`}
          </p>
          <p>
            <Link to="/profile">個人資料</Link>
            {profile?.role === "admin" && (
              <>
                {" ｜ "}
                <Link to="/admin">行政管理</Link>
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="card">
          <p>
            <Link to="/login">登入</Link> ｜ <Link to="/register">註冊</Link>
          </p>
          <p className="muted">登入後可發表評論；維修人員可管理維修紀錄；行政人員可管理設施。</p>
        </div>
      )}
    </div>
  );
}
