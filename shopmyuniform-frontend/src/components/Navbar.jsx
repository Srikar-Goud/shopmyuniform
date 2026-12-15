import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { IconSearch, IconUser, IconClose } from "./Icons";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = [
    ["/", "Home"],
    ["/#schools", "Shop by school"],
    ["/#categories", "Categories"],
    ["/orders", "My orders"],
  ];
  return (
    <header
      className="store-header"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <div className="store-width">
        <button className="menu-toggle" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? (
            <IconClose />
          ) : (
            <svg viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path d="M2 5h20M2 12h20M2 19h20" />
            </svg>
          )}
        </button>
        <Link className="wordmark" to="/" onClick={() => setOpen(false)}>
          <svg viewBox="0 0 44 48" width="40" aria-hidden="true">
            <path fill="currentColor" d="M2 6 22 1l20 5v17q0 15-20 24Q2 38 2 23Z" />
            <path fill="white" d="m9 11 8-3 5 6-6 7Zm26 0-8-3-5 6 6 7Z" />
            <path fill="#ffc548" d="m22 16 4 5-2 2 3 9-5 5-5-5 3-9-2-2Z" />
          </svg>
          ShopMyUniform
        </Link>
        <nav className={open ? "expanded" : ""} onClick={() => setOpen(false)}>
          {links.map(([url, name]) => (
            <Link key={url} to={url} aria-current={pathname + hash === url ? "page" : undefined}>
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
          <Link to="/#search" aria-label="Search">
            <IconSearch />
          </Link>
          <Link to={user ? "/profile" : "/login"} aria-label={user ? "My account" : "Sign in"}>
            <IconUser />
          </Link>
          <Link to="/cart" aria-label={`Cart, ${itemCount} items`}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            >
              <path d="M4 8h16l1 13H3ZM8 10V6a4 4 0 0 1 8 0v4" />
            </svg>
            <span>{itemCount}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
