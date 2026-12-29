import { useEffect, useRef, useState } from "react";

// Holding arms the order. Releasing inside the button submits through native validation.
// Keyboard, switch and single-tap users get a second explicit confirmation instead.
export default function Hold({ total, disabled, action }) {
  const [phase, set] = useState("idle");
  const timer = useRef(),
    armed = useRef(false),
    skip = useRef(false),
    pointer = useRef(null);
  function cancel() {
    clearTimeout(timer.current);
    armed.current = false;
    pointer.current = null;
    set("idle");
  }
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    cancel();
  }, [total, disabled, action]);
  function begin(e) {
    if (!e.isPrimary || e.button !== 0 || phase === "confirm") return;
    pointer.current = e.pointerId;
    skip.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    set("holding");
    timer.current = setTimeout(() => {
      armed.current = true;
      set("armed");
    }, 800);
  }
  function inside(e) {
    const r = e.currentTarget.getBoundingClientRect();
    return (
      e.clientX >= r.left &&
      e.clientX <= r.right &&
      e.clientY >= r.top &&
      e.clientY <= r.bottom
    );
  }
  function release(e) {
    if (e.pointerId !== pointer.current) return;
    const ready = armed.current;
    cancel();
    if (ready && inside(e)) {
      skip.current = true;
      e.currentTarget.form.requestSubmit(
        e.currentTarget.form.querySelector("[data-confirmed]"),
      );
    }
  }
  function click(e) {
    if (skip.current && e.detail) {
      skip.current = false;
      return;
    }
    if (phase === "confirm") {
      cancel();
      e.currentTarget.form.requestSubmit(
        e.currentTarget.form.querySelector("[data-confirmed]"),
      );
    } else {
      set("confirm");
    }
  }
  return (
    <div className="hold-wrap">
      <button
        type="button"
        className="btn-primary w-full hold"
        data-phase={phase}
        disabled={disabled}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={begin}
        onPointerMove={(e) => {
          if (e.pointerId === pointer.current && !inside(e)) {
            skip.current = true;
            cancel();
          }
        }}
        onPointerCancel={cancel}
        onPointerUp={release}
        onClick={click}
        onBlur={cancel}
        onKeyDown={(e) => {
          if (e.key === "Escape") cancel();
        }}
      >
        <span>
          {disabled
            ? "Updating…"
            : phase === "confirm"
              ? action
                ? "Open collection"
                : "Confirm order"
              : phase === "armed"
                ? "Release to confirm"
                : action
                  ? "Hold to confirm"
                  : "Hold to place order"}{" "}
          {action ? "· " + action : "· ₹" + total}
        </span>
      </button>
      <p className="text-center text-sm mt-2" aria-live="polite">
        {phase === "confirm"
          ? "Press again to confirm, or move away to cancel."
          : "Hold and release, or tap twice to confirm."}
      </p>
    </div>
  );
}
