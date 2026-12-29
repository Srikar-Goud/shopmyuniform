import { Fragment, useRef, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import Hold from "../components/Hold";
import { Arrow } from "../components/Editorial";
import { ease } from "../components/Motion";

const edits = [
  {
    id: "everyday",
    image: "school-morning",
    title: "Everyday",
    accent: "classics.",
    category: "Shirts",
    path: "shirt",
    alt: "Two students walking to school in white shirts and striped ties",
  },
  {
    id: "sports",
    image: "campus",
    title: "On the",
    accent: "track.",
    category: "PE kits",
    path: "pe-kit",
    alt: "Students on the track in green sports uniforms",
  },
  {
    id: "academy",
    image: "academy",
    title: "Formal",
    accent: "days.",
    category: "Blazers",
    path: "blazer",
    alt: "School blazer and burgundy knitwear",
  },
];

function Panel({ edit, index, select }) {
  const section = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setReady(!document.querySelector(".logo-veil"));
    sync();
    window.addEventListener("introend", sync);
    return () => window.removeEventListener("introend", sync);
  }, []);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ["start end", "start start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-15%", "0%"]);
  const canvas = useRef(null);
  useEffect(() => {
    if (!ready || index || reduced || navigator.connection?.saveData) return;
    let dispose,
      active = true;
    import("../components/weave")
      .then(({ weave }) => {
        if (active) dispose = weave(canvas.current, section.current);
      })
      .catch(() => {
        /* The image is the fallback on unsupported devices. */
      });
    return () => {
      active = false;
      dispose?.();
    };
  }, [ready, index, reduced]);
  const Heading = index ? "h2" : "h1";
  return (
    <section
      className={"spread " + edit.id}
      data-slide={index}
      ref={section}

    >
      <motion.img
        className="spread-image"
        src={"/" + edit.image + ".webp"}
        alt={edit.alt}
        loading={index ? "lazy" : "eager"}
        style={{ y: reduced || !index ? 0 : y }}
      />
      {!index && <canvas className="weave" ref={canvas} aria-hidden="true" />}
      <motion.div
        className="spread-copy"
        initial={reduced ? false : "hidden"}
        whileInView={ready ? "shown" : "hidden"}
        viewport={{ amount: 0.45 }}
        variants={{ shown: { transition: { staggerChildren: 0.06 } } }}
      >
        {[
          <p key="label" className="folio">
            0{index + 1} / 03 &nbsp; — &nbsp; School lookbook
          </p>,
          <Heading key="title">
            {edit.title}
            <br />
            <em>{edit.accent}</em>
          </Heading>,
          <Link key="shop" className="lit" to={"/category/" + edit.path}>
            Shop {edit.category.toLowerCase()} <Arrow />
          </Link>,
        ].map((child) => (
          <motion.div
            key={child.key}
            variants={{
              hidden: { opacity: 0, y: 24 },
              shown: { opacity: 1, y: 0, transition: { ease, duration: 0.6 } },
            }}
          >
            {child}
          </motion.div>
        ))}
      </motion.div>
      <div className="spread-controls">
        <a
          href={"#" + (edits[index + 1]?.id || "choose")}
          className="next-spread"
        >
          <Arrow />
          {index === 2 ? "Choose a collection" : "Scroll to explore"}
        </a>
        <div className="prints">
          {edits.map((item, i) => (
            <a
              key={item.id}
              href={"#" + item.id}
              aria-label={item.category}
              aria-current={index === i ? "step" : undefined}
              onClick={() => select(i)}
            >
              <img src={"/" + item.id + "-preview.webp"} alt="" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Lookbook() {
  const [selected, select] = useState(0);
  const navigate = useNavigate();
  const current = edits[selected];
  return (
    <article className="lookbook">
      {edits.map((edit, index) => (
        <Fragment key={edit.id}>
          <span id={edit.id} className="spread-marker" />
          <Panel {...{ edit, index, select }} />
        </Fragment>
      ))}
      <section id="choose">
        <p className="folio">Shop the lookbook</p>
        <h2>Pick your collection</h2>
        <div className="prints">
          {edits.map((item, i) => (
            <button
              key={item.id}
              aria-label={item.category}
              aria-pressed={selected === i}
              onClick={() => select(i)}
            >
              <img src={"/" + item.id + "-preview.webp"} alt="" />
            </button>
          ))}
        </div>
        <form
          key={current.id}
          onSubmit={(e) => {
            e.preventDefault();
            navigate("/category/" + current.path);
          }}
        >
          <button type="submit" hidden data-confirmed />
          <Hold action={current.category} />
        </form>
      </section>
    </article>
  );
}
