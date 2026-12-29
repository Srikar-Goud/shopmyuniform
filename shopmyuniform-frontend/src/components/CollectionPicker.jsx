import { useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { edits } from "../collections";
import { Arrow } from "./Editorial";
import "./collection-picker.css";

export default function CollectionPicker() {
  const [index, choose] = useState(0);
  const navigate = useNavigate();
  const card = useRef(null);
  const tabs = useRef([]);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: card, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.85, 1]);
  const active = edits[index];

  function onKey(event) {
    const next = {
      ArrowRight: (index + 1) % edits.length,
      ArrowLeft: (index + edits.length - 1) % edits.length,
      Home: 0,
      End: edits.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(next);
    tabs.current[next].focus();
  }

  return (
    <section ref={card} className="store-width collection-picker" aria-label="School lookbook">
      <motion.div className="picker-card" style={{ scale: reduced ? 1 : scale }}>
        <div className="picker-tabs" role="tablist" aria-label="Choose a look" onKeyDown={onKey}>
          <span aria-hidden="true" style={{ transform: "translateX(" + index * 100 + "%)" }} />
          {edits.map((edit, i) => (
            <button
              key={edit.id}
              id={"tab-" + edit.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              role="tab"
              aria-selected={index === i}
              tabIndex={index === i ? 0 : -1}
              aria-controls="look-preview"
              onClick={() => choose(i)}
            >
              {edit.label}
            </button>
          ))}
        </div>
        <div className="picker-photos" aria-hidden="true">
          {edits.map((edit, i) => (
            <div key={edit.id} data-position={(i - index + edits.length) % edits.length}>
              <img
                alt=""
                loading="lazy"
                decoding="async"
                src={"/" + edit.image + ".webp"}
                className={edit.id}
              />
            </div>
          ))}
        </div>
        <div role="tabpanel" id="look-preview" aria-labelledby={"tab-" + active.id}>
          <div className="kicker">The lookbook &nbsp; / &nbsp; 0{index + 1}</div>
          <h2 key={active.id}>
            {active.title} <em>{active.accent}</em>
          </h2>
          <button type="button" className="lit" onClick={() => navigate("/hero#" + active.id)}>
            Open lookbook <Arrow />
          </button>
        </div>
      </motion.div>
    </section>
  );
}
