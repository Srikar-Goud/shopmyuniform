import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Reveal from "./Reveal";
const groups = {
  Shop: {
    "Find my school": "/#schools",
    Uniforms: "/#categories",
    Accessories: "/#accessories",
    Books: "/#books",
    Saved: "/saved",
  },
  Help: {
    "Size guide": "sizes",
    "Track orders": "/orders",
    Shipping: "shipping",
    Returns: "returns",
    FAQ: "faq",
  },
  Company: { About: "about", Contact: "contact", "Bulk orders": "bulk" },
  Policies: { Privacy: "privacy", Terms: "terms", Refunds: "refund" },
};
export default function Footer() {
  const { user } = useAuth();
  return (
    <footer>
      <div className="store-width">
        <Reveal>
          <div className="foot-grid">
            {Object.entries(groups).map(([title, links]) => (
              <section key={title}>
                <h2>{title}</h2>
                {Object.entries(links).map(([label, to]) => (
                  <Link key={to} to={to.startsWith("/") ? to : "/help/" + to}>
                    {label}
                  </Link>
                ))}
              </section>
            ))}
          </div>
        </Reveal>
        <Reveal>
          <Link to="/" className="signature">
            ShopMyUniform
          </Link>
        </Reveal>
        <div className="flex gap-6 flex-wrap items-center">
          <small>© {new Date().getFullYear()} ShopMyUniform</small>
          {user && !user.guest ? (
            <button onClick={() => document.querySelector("[data-chat-widget]")?.click()}>Ask support</button>
          ) : (
            <Link to="/login">Sign in for support</Link>
          )}
        </div>
      </div>
    </footer>
  );
}
