import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export default function Footer() {
  const { user } = useAuth();
  return (
    <footer>
      <div className="store-width">
        <div>
          <Link className="wordmark" to="/">
            ShopMyUniform
          </Link>
          <small>© {new Date().getFullYear()} · Hyderabad, India</small>
        </div>
        <div className="foot-links">
          <Link to="/#schools">Find my school</Link>
          <Link to="/#categories">Uniforms</Link>
          <Link to="/#accessories">Accessories</Link>
          <Link to="/#books">Books</Link>
          <Link to="/orders">Track orders</Link>
          {user ? (
            <button onClick={() => document.querySelector("[data-chat-widget]")?.click()}>Ask support</button>
          ) : (
            <Link to="/login">Sign in for support</Link>
          )}
        </div>
      </div>
    </footer>
  );
}
