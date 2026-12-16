import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Arrow } from "./Editorial";

export default function AccountForm({ registering = false }) {
  const { guest, login, register } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("parent");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const { name, email, password } = Object.fromEntries(new FormData(e.currentTarget));
    setLoading(true);
    setError("");
    try {
      if (registering) await register({ name, email, password, role });
      else await login(email, password);
      navigate(
        registering
          ? "/profile?setup=1"
          : sessionStorage
              .getItem("returnPath")
              ?.match(/^\/(?:products\/[a-f0-9]{24}|profile|checkout|cart|orders(?:\/[\w-]+)?)$/i)?.[0] ||
              "/",
      );
      if (!registering) sessionStorage.removeItem("returnPath");
    } catch (err) {
      setError(err.response?.data?.message || "Please check your details and try again.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className={"auth " + (registering ? "joining" : "")}>
      <div className="auth-photo" aria-hidden="true">
        <div className="auth-image" />
        <div>
          <div className="kicker">ShopMyUniform</div>
          <p>
            {registering ? "Your school," : "Every day,"}
            <br />
            <em>{registering ? "your uniform." : "a fresh start."}</em>
          </p>
        </div>
      </div>
      <div className="form-wrap">
        <form onSubmit={submit}>
          <div className="kicker">{registering ? "New account" : "My account"}</div>
          <h1>{registering ? "Create an account" : "Welcome back"}</h1>
          <p>
            {registering
              ? "Save your school and track your orders."
              : "Sign in to see your orders and saved school."}
          </p>
          {registering && (
            <>
              <fieldset>
                <legend>I am a</legend>
                <div className="roles">
                  {["parent", "student"].map((r) => (
                    <button type="button" key={r} aria-pressed={role === r} onClick={() => setRole(r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label>
                Your name
                <input name="name" autoComplete="name" placeholder="Full name" required maxLength={200} />
              </label>
            </>
          )}
          <label>
            Email address
            <input type="email" name="email" required autoComplete="email" placeholder="you@example.com" />
          </label>
          <div className="password">
            <label>
              Password
              <input
                type={show ? "text" : "password"}
                name="password"
                required
                minLength={registering ? 10 : undefined}
                autoComplete={registering ? "new-password" : "current-password"}
                placeholder={registering ? "At least 10 characters" : "Enter your password"}
              />
            </label>
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow(!show)}
            >
              {show ? "Hide" : "Show"}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-red-600">
              {error}
            </p>
          )}
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Please wait…" : registering ? "Create account" : "Sign in"}
            <Arrow />
          </button>
          {!registering && (
            <details>
              <summary>Continue as a guest</summary>
              <p>
                Orders are accessible only during this guest session. Save your order details before signing
                out.
              </p>
              <button
                type="button"
                className="btn-secondary"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await guest();
                    const path = sessionStorage.getItem("returnPath");
                    sessionStorage.removeItem("returnPath");
                    navigate(/^\/(products\/[a-f0-9]{24}|cart|checkout)$/.test(path) ? path : "/");
                  } catch {
                    setError("Unable to start a guest session");
                    setLoading(false);
                  }
                }}
              >
                Start guest session
              </button>
            </details>
          )}
          {!registering && <Link to="/recover">Forgot password?</Link>}
          <div className="swap">
            {registering ? "Already have an account?" : "New here?"}{" "}
            <Link to={registering ? "/login" : "/register"}>
              {registering ? "Sign in" : "Create an account"}
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
