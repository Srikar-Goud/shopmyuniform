import { useEffect, useRef, useState } from "react";
import { IconSchool } from "./Icons";
import ProductImage, { AccessoryArt, accessories } from "./ProductImage";
import Reveal from "./Reveal";

export function Arrow({ back = false }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      style={{ transform: back ? "rotate(180deg)" : undefined }}
    >
      <path d="M3 12h17m-7-7 7 7-7 7" />
    </svg>
  );
}
const slides = [
  [
    "academy",
    "The school collection",
    "Schoolwear,",
    "redefined.",
    "Premium uniforms and everyday essentials, tailored to your school.",
    "Two students in a navy blazer and burgundy sweater",
  ],
  [
    "sports",
    "The sports collection",
    "Made to",
    "move.",
    "From morning drills to match day, find your school’s PE kit.",
    "Students in school sports kits on the track",
  ],
  [
    "everyday",
    "The everyday collection",
    "A fresh",
    "start.",
    "Crisp shirts and classic ties for the week ahead.",
    "Students in white shirts and striped ties",
  ],
];
export function Campaign({ chooseCategory }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [visible, setVisible] = useState(true);
  const hero = useRef(null);
  const [loaded, load] = useState([0]);
  useEffect(() => {
    load((prev) => (prev.includes(index) ? prev : [...prev, index]));
    if (paused || !visible || navigator.connection?.saveData) return;
    const next = (index + 1) % slides.length;
    const timer = setTimeout(() => load((prev) => (prev.includes(next) ? prev : [...prev, next])), 7000);
    return () => clearTimeout(timer);
  }, [index, paused, visible]);
  const touch = useRef(null);
  const canvas = useRef(null);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let dispose,
      version = 0;
    function sync() {
      dispose?.();
      dispose = null;
      const n = ++version;
      if (!media.matches && !navigator.connection?.saveData) {
        import("./weave")
          .then(({ weave }) => {
            if (n === version) dispose = weave(canvas.current, hero.current);
          })
          .catch(() => {
            /* Editorial photo remains visible. */
          });
      }
    }
    sync();
    media.addEventListener("change", sync);
    return () => {
      version++;
      dispose?.();
      media.removeEventListener("change", sync);
    };
  }, []);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(hero.current);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => setPaused(true);
    motion.addEventListener("change", stop);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", stop);
    };
  }, []);
  useEffect(() => {
    if (paused || !visible) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % slides.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [paused, visible]);
  function move(step) {
    setPaused(true);
    setIndex((i) => (i + step + slides.length) % slides.length);
  }
  const [photo, caption, line, accent, description] = slides[index];
  return (
    <section
      ref={hero}
      data-slide={index}
      className="campaign"
      aria-roledescription="carousel"
      aria-label="Featured collections"
      onFocus={(e) => {
        if (e.target.matches(":focus-visible") && !e.target.closest(".count")) setPaused(true);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") move(1);
        if (e.key === "ArrowLeft") move(-1);
      }}
      onTouchStart={(e) => {
        touch.current = e.touches[0];
      }}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current.clientX;
        if (Math.abs(dx) > Math.max(50, Math.abs(e.changedTouches[0].clientY - touch.current.clientY)))
          move(dx < 0 ? 1 : -1);
      }}
    >
      <div className="scene">
        {slides.map(([name, , , , , alt], i) => (
          <div
            key={name}
            aria-hidden={i !== index}
            className={"photo " + name + (i === index ? " current" : "")}
          >
            {(loaded.includes(i) || index === i) && (
              <img
                src={
                  { academy: "/academy.webp", sports: "/campus.webp", everyday: "/school-morning.webp" }[name]
                }
                srcSet={name === "academy" ? "/academy-small.webp 820w, /academy.webp 1922w" : undefined}
                sizes="100vw"
                decoding="async"
                width={name === "academy" ? 1922 : name === "sports" ? 1254 : 1536}
                height={name === "academy" ? 818 : name === "sports" ? 1254 : 1024}
                loading={i === 0 ? "eager" : "lazy"}
                alt={alt}
                fetchPriority={index === i ? "high" : "low"}
              />
            )}
          </div>
        ))}
      </div>
      <canvas className="weave" aria-hidden="true" ref={canvas} />
      <div className="store-width stage">
        <div className="message" aria-live={paused ? "polite" : "off"}>
          <div key={photo} className="caption">
            <div className="kicker">{caption}</div>
            <h1>
              <span>{line}</span>
              <br />
              <em>{accent}</em>
            </h1>
            <p>{description}</p>
          </div>
          <div className="hero-links">
            <a className="ivory" href="#schools">
              <IconSchool className="w-5" />
              Find my school
            </a>
            <button onClick={() => chooseCategory(["", "PE Kit", "Shirt"][index])}>
              {["Shop all uniforms", "Shop PE kits", "Shop shirts"][index]} <Arrow />
            </button>
          </div>
        </div>
        <div className="playback">
          <div className="collection-stack" role="group" aria-label="Choose collection">
            {slides.map(([key, caption], i) => (
              <button
                key={key}
                style={{ "--rank": (i - index + 3) % 3, "--turn": (i - 1) * 6 + "deg" }}
                aria-label={caption}
                aria-pressed={i === index}
                onClick={() => {
                  setPaused(true);
                  setIndex(i);
                }}
              >
                <img
                  width="72"
                  height="90"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  src={"/" + key + "-preview.webp"}
                />
              </button>
            ))}
          </div>
          <div className="count">
            0{index + 1}
            <span>
              <i style={{ transform: "translateX(" + index * 100 + "%)" }} />
            </span>
            03
            <button
              aria-label={paused ? "Play slideshow" : "Pause slideshow"}
              onClick={() => setPaused(!paused)}
            >
              <svg width="15" viewBox="0 0 16 16" fill="currentColor">
                <path d={paused ? "M4 2l10 6-10 6Z" : "M4 2h2v12H4zm6 0h2v12h-2z"} />
              </svg>
            </button>
          </div>
          <div className="steps">
            <button aria-label="Previous slide" onClick={() => move(-1)}>
              <Arrow back />
            </button>
            <button aria-label="Next slide" onClick={() => move(1)}>
              <Arrow />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

const outfits = [
  ["Shirts", "Shirt"],
  ["Pinafores", "Pinafore"],
  ["Sweaters", "Sweater"],
  ["Blazers", "Blazer"],
  ["Sportswear", "PE Kit"],
  ["Trousers", "Trousers"],
  ["Skirts", "Skirt"],
  ["Ties", "Tie"],
  ["Shoes", "Shoes"],
  ["Accessories", "Accessory"],
];
export function Rail({ extras = false, select }) {
  const rail = useRef(null);
  const [edges, setEdges] = useState([true, false]);
  const [expanded, setExpanded] = useState(false);
  function update() {
    if (!rail.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = rail.current;
    const start = scrollLeft < 2,
      end = scrollLeft + clientWidth >= scrollWidth - 2;
    setEdges((prev) => (prev[0] === start && prev[1] === end ? prev : [start, end]));
  }
  useEffect(() => {
    if (!rail.current) return;
    const observer = new ResizeObserver(update);
    observer.observe(rail.current);
    return () => observer.disconnect();
  }, [expanded]);
  const title = extras ? "Accessories" : "The uniform edit";
  return (
    <section
      className={"shelf store-width" + (extras ? " extras" : "")}
      id={extras ? "accessories" : "categories"}
    >
      <div className="shelf-top">
        <h2>{title}</h2>
        <div className="steps">
          <button className="view" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? "Show less" : "View all"}
          </button>
          {!expanded &&
            [-1, 1].map((step, i) => (
              <button
                key={step}
                disabled={edges[i]}
                aria-label={(i ? "Next " : "Previous ") + title}
                onClick={() =>
                  rail.current.scrollBy({
                    left: step * (rail.current.children[1].offsetLeft - rail.current.children[0].offsetLeft),
                  })
                }
              >
                <Arrow back={!i} />
              </button>
            ))}
        </div>
      </div>
      <div className={"rail" + (expanded ? " expanded" : "")} ref={rail} onScroll={update}>
        {(extras ? accessories : outfits).map(([name, value], i) => (
          <button key={name} onClick={() => select(value)}>
            <div className={"frame" + (!extras && i >= 5 ? " flat" : "")}>
              {extras ? (
                <AccessoryArt index={value} />
              ) : i >= 5 ? (
                <ProductImage product={{ name, value, category: value }} />
              ) : (
                <span className="look" style={{ backgroundPosition: i * 25 + "% 0%" }} />
              )}
            </div>
            <div className="label">
              {name}
              <Arrow />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

export function SchoolFinder({ schools, error, chooseSchool }) {
  const [term, setTerm] = useState("");
  const options = schools?.filter((s) =>
    (s.name + " " + s.address).toLowerCase().includes(term.toLowerCase()),
  );
  return (
    <>
      {schools?.some((s) => s.logo?.startsWith("https://")) && (
        <div className="overflow-hidden">
          <div className="school-marks">
            {[0, 1].map((i) => (
              <div className="flex gap-12 px-6" key={i} aria-hidden={i === 1}>
                {schools
                  .filter((s) => s.logo?.startsWith("https://"))
                  .map((s) => (
                    <img
                      key={s._id}
                      src={s.logo}
                      width="76"
                      height="76"
                      loading="lazy"
                      alt={s.name}
                      className="object-contain"
                    />
                  ))}
              </div>
            ))}
          </div>
        </div>
      )}
      <section className="finder" id="schools">
        <div
          className="campus"
          role="img"
          aria-label="Illustration of a school courtyard with stone arches"
        />
        <div className="school-list">
          <div className="kicker">School directory</div>
          <h2>Find your school</h2>
          <input
            type="search"
            placeholder="Search by school or location"
            aria-label="Search by school or location"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
          <div>
            {!options?.length && (
              <p role="status">
                {error
                  ? "School directory unavailable. Please reload to retry."
                  : options
                    ? "No matching schools."
                    : "Loading schools…"}
              </p>
            )}
            {options?.map((s) => (
              <button key={s._id} onClick={() => chooseSchool(s._id)}>
                <span>
                  {s.name}
                  <small>{s.address}</small>
                </span>
                <Arrow />
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
export function Books() {
  return (
    <section className="books" id="books">
      <div className="store-width">
        <Reveal>
          <div className="kicker">Upcoming</div>
          <h2>Books &amp; stationery</h2>
          <p>Textbooks and notebooks are coming soon.</p>
        </Reveal>
        {["Textbooks", "Notebooks"].map((name, i) => (
          <Reveal key={name} delay={100 + i * 100}>
            <div className="book">
              <div className="cover">
                <AccessoryArt index={9 + i} />
              </div>
              <h3>{name}</h3>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
