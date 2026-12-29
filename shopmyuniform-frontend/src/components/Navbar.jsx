import api from "../api/axios";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useRef, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { IconSearch, IconUser } from "./Icons";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const [announcement, banner] = useState("");
  useEffect(() => {
    api
      .get("/announcement")
      .then((r) => banner(r.data.message))
      .catch(() => {});
  }, []);
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(document.documentElement.dataset.theme === "dark");
  function toggleTheme() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem("smu_theme", theme);
    } catch {
      /* storage unavailable */
    }
  }
  const trigger = useRef(null),
    menu = useRef(null);
  useEffect(() => {
    if (open) menu.current.querySelector("a")?.focus();
  }, [open]);
  function handleKeys(e) {
    if (!open) return;
    if (e.key === "Escape") {
      setOpen(false);
      trigger.current.focus();
    }
    if (e.key === "Tab") {
      const targets = [trigger.current, ...menu.current.querySelectorAll("a,button")];
      const next = (targets.indexOf(e.target) + (e.shiftKey ? -1 : 1) + targets.length) % targets.length;
      e.preventDefault();
      targets[next].focus();
    }
  }
  const links = [
    pathname === "/hero" ? ["/", "Shop home"] : ["/hero", "Lookbook"],
    ["/saved", "Saved"],
    ["/shop", "Shop"],
    ["/#accessories", "Accessories"],
    ["/#books", "Books"],
    ["/#schools", "Schools"],
    ...(user?.admin ? [["/admin", "Admin"]] : []),
    ...(user ? [["/orders", "My orders"]] : []),
  ];
  return (
    <header
      className="store-header"
      onKeyDown={handleKeys}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      {announcement && <p className="bg-navy text-cream py-2 text-center text-sm">{announcement}</p>}
      <div className="store-width">
        <button
          ref={trigger}
          className="menu-toggle"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="morph" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </button>
        <Link className="wordmark" to="/" onClick={() => setOpen(false)}>
          <svg className="brand-crest" viewBox="0 0 44 48" width="40" aria-hidden="true">
            <path fill="currentColor" d="M2 6 22 1l20 5v17q0 15-20 24Q2 38 2 23Z" />
            <path
              className="brand-shirt"
              fill="#fffaf0"
              d="M14 7 4 13 1 23l7 4 3-4v17h22V23l3 4 7-4-3-10-10-6-8 7Z"
            />
            <path fill="white" d="m9 11 8-3 5 6-6 7Zm26 0-8-3-5 6 6 7Z" />
            <path className="brand-tie" fill="#ffc548" d="m22 16 4 5-2 2 3 9-5 5-5-5 3-9-2-2Z" />
          </svg>
          <span className="brand-name">ShopMyUniform</span>
        </Link>
        <nav ref={menu} className={open ? "expanded" : ""} onClick={() => setOpen(false)}>
          {links.map(([url, name]) => (
            <Link
              key={url}
              to={url}
              aria-current={
                pathname + hash === url || (url === "/shop" && pathname.startsWith("/category/"))
                  ? "page"
                  : undefined
              }
            >
              {name}
            </Link>
          ))}
          {user && (
            <button
              onClick={async () => {
                try {
                  await logout();
                  navigate("/login", { replace: true });
                } catch {
                  window.alert("Sign out failed. Please try again.");
                }
              }}
            >
              Sign out
            </button>
          )}
        </nav>
        <div className="store-actions" onClick={() => setOpen(false)}>
          <Link to="/shop#search" aria-label="Search">
            <IconSearch />
          </Link>
          <button aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={toggleTheme}>
            <svg
              viewBox="0 0 24 24"
              key={String(dark)}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {dark ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                </>
              ) : (
                <path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z" />
              )}
            </svg>
          </button>
          <Link to={user ? "/profile" : "/login"} aria-label={user ? "My account" : "Sign in"}>
            <IconUser />
          </Link>
          <Link id="cart-target" to="/cart" aria-label={`Cart, ${itemCount} items`}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            >
              <path d="M4 8h16l1 13H3ZM8 10V6a4 4 0 0 1 8 0v4" />
            </svg>
            <span key={itemCount}>{itemCount}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
