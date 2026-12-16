import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
export default function Recover() {
  const [token] = useState(() => location.hash.slice(1));
  const purpose = new URLSearchParams(location.search).get("purpose") === "verify" ? "verify" : "reset";
  const [message, set] = useState("");
  async function submit(e) {
    e.preventDefault();
    try {
      const { data } = await api.post(token ? "/auth/redeem" : "/auth/request-link", {
        purpose,
        ...(token ? { token } : {}),
        ...Object.fromEntries(new FormData(e.currentTarget)),
      });
      set(data.message);
    } catch (e) {
      set(e.response?.data?.message || "Please try again.");
    }
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-md grid gap-6 px-6 py-20">
      <h1 className="font-display text-4xl">{purpose === "verify" ? "Verify email" : "Reset password"}</h1>
      {!token ? (
        <label>
          Email
          <input className="input w-full" name="email" type="email" required />
        </label>
      ) : (
        purpose === "reset" && (
          <label>
            New password
            <input
              className="input w-full"
              type="password"
              autoComplete="new-password"
              name="password"
              required
              minLength={10}
            />
          </label>
        )
      )}
      <button className="btn-primary">{token ? "Confirm" : "Email a link"}</button>
      <p role="status">{message}</p>
      <Link to="/login">Back to sign in</Link>
    </form>
  );
}
