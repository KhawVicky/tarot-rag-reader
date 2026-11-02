import { Menu, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="min-h-screen overflow-x-hidden bg-midnight text-[#f8efd2]">
      <div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_20%_10%,rgba(217,183,95,0.16),transparent_30%),radial-gradient(circle_at_85%_15%,rgba(82,32,139,0.32),transparent_32%),linear-gradient(135deg,#090713,#160d25_48%,#05040b)]" />
      <div className="fixed inset-0 -z-10 opacity-[0.13] [background-image:linear-gradient(rgba(244,223,158,.22)_1px,transparent_1px),linear-gradient(90deg,rgba(244,223,158,.18)_1px,transparent_1px)] [background-size:42px_42px]" />
      <header className="site-header-shell">
        <div className="site-header">
          <Link aria-label="返回 Tarot 抽牌桌" className="site-logo" onClick={closeMenu} to="/">
            <span aria-hidden="true" className="site-logo-mark">
              <Sparkles size={18} />
            </span>
            <span className="site-logo-copy">
              <strong>Tarot RAG</strong>
              <small>Reader</small>
            </span>
          </Link>

          <button
            aria-controls="primary-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
            className="site-menu-button"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>

          <nav className={`site-nav ${menuOpen ? "site-nav-open" : ""}`} id="primary-navigation" aria-label="主菜单">
            <NavLink className={({ isActive }) => `site-nav-link ${isActive ? "site-nav-link-active" : ""}`} end onClick={closeMenu} to="/">
              抽牌桌
            </NavLink>
            <NavLink className={({ isActive }) => `site-nav-link ${isActive ? "site-nav-link-active" : ""}`} onClick={closeMenu} to="/reading">
              手动填写
            </NavLink>
          </nav>
        </div>
      </header>
      <Outlet />
    </main>
  );
}

