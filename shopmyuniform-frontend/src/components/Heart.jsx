import { useState } from "react";
import { useAuth } from "../context/AuthContext";
export function savedKey(user) {
  return "saved:" + (user?._id || "guest");
}
export function saved(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
export function Heart({ product }) {
  const { user } = useAuth(),
    key = savedKey(user);
  const [active, set] = useState(() => saved(key).includes(product._id));
  function toggle() {
    const ids = new Set(saved(key));
    if (active) ids.delete(product._id);
    else ids.add(product._id);
    try {
      localStorage.setItem(key, JSON.stringify([...ids]));
      set(!active);
      window.dispatchEvent(new Event("saved"));
    } catch {
      alert("Device storage unavailable");
    }
  }
  return (
    <button className="heart" aria-label={"Save " + product.name} aria-pressed={active} onClick={toggle}>
      {active ? "♥" : "♡"}
    </button>
  );
}
