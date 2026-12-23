import "./App.css";
import { AuthProvider, useAuth } from "./auth/AuthContext";
import { Link, useRoute } from "./lib/router";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import FacilitySearch from "./pages/FacilitySearch";
import FacilityDetail from "./pages/FacilityDetail";
import Admin from "./pages/Admin";
import CommentsOverview from "./pages/CommentsOverview";
import RepairsOverview from "./pages/RepairsOverview";
import { ROLE_LABEL } from "./types";

function Nav() {
  const { user, profile, signOut } = useAuth();
  return (
    <nav className="nav">
      <Link to="/"><span className="brand">校園設施平台</span></Link>
      <Link to="/facilities">設施查詢</Link>
      {profile?.role === "admin" && <Link to="/admin">行政管理</Link>}
      <span className="spacer" />
      {user ? (
        <>
          <Link to="/profile">{profile ? `${profile.name}（${ROLE_LABEL[profile.role]}）` : "個人資料"}</Link>
          <button onClick={signOut}>登出</button>
        </>
      ) : (
        <>
          <Link to="/login">登入</Link>
          <Link to="/register">註冊</Link>
        </>
      )}
    </nav>
  );
}

function Routes() {
  const path = useRoute();
  const { ready } = useAuth();
  if (!ready) return <p className="muted">載入中…</p>;
  const m = path.match(/^\/facilities\/(\d+)$/);
  if (m) return <FacilityDetail key={m[1]} id={Number(m[1])} />;
  switch (path) {
    case "/": return <Home />;
    case "/login": return <Login />;
    case "/register": return <Register />;
    case "/profile": return <Profile />;
    case "/facilities": return <FacilitySearch />;
    case "/comments": return <CommentsOverview />;
    case "/repairs": return <RepairsOverview />;
    case "/admin": return <Admin />;
    default: return <p>找不到頁面。<Link to="/">回首頁</Link></p>;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <Nav />
      <main className="main">
        <Routes />
      </main>
      <footer className="footer">校園設施管理平台 ｜ 查詢設施、評論評分、維修紀錄</footer>
    </AuthProvider>
  );
}
