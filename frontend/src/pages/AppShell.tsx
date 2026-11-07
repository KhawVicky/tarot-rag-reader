import { Layers3, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="min-h-screen overflow-x-hidden bg-midnight text-[#f1e7d3]">
      <header className="site-header-shell">
        <div className="site-header">
          <Link aria-label="返回 Tarot 抽牌桌" className="site-logo" onClick={closeMenu} to="/">
            <span aria-hidden="true" className="site-logo-mark">
              <Layers3 size={18} />
            </span>
            <span className="site-logo-copy">
              <strong>塔罗</strong>
              <small>Tarot reader</small>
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
            <NavLink className={({ isActive }) => `site-nav-link ${isActive ? "site-nav-link-active" : ""}`} onClick={closeMenu} to="/records">
              我的记录
            </NavLink>
          </nav>
        </div>
      </header>
      <Outlet />
    </main>
  );
}

