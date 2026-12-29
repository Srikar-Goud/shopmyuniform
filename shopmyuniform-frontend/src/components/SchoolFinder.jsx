import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import campuses from "../campuses.json";
import { Arrow } from "./Editorial";
import ProductImage from "./ProductImage";
import api from "../api/axios";
import "./directory.css";

const guides = {
  army: [
    "https://www.apsbolarum.edu.in/public/assets/images/documents/School-Uniform26.pdf",
    "White half-sleeve logo shirt and tie. Boys wear grey shorts in I–VI and grey trousers in VII–XII. Girls wear a grey skirt in I–II and a divided skirt from III.",
    "Black shoes, steel-grey socks and black hair bands or ribbons. On Wednesdays, wear the house T-shirt, tracksuit, white shoes and socks, and white hair accessories.",
  ],
  hps: [
    "https://www.hpsbegumpet.org.in/school-uniform-details/",
    "Boys wear khaki shirts with khaki shorts in I–VIII and trousers from IX. Primary girls wear a cream shirt, olive pinafore and matching belt with black cycling shorts.",
    "Black shoes, khaki socks for boys and white socks for primary girls. Navy cardigan for winter. For PT, a white T-shirt, house shorts, white socks and sports shoes.",
  ],
  ram: [
    "https://hpsramanthapur.org/school-uniform/",
    "Boys wear short-sleeve khaki shirts with shorts, switching to khaki trousers in VIII. Girls wear a cream blouse and olive pinafore.",
    "Black shoes with khaki socks for boys and white socks for girls. Boys wear a black belt. Check the school’s sports chart for house colours and shorts or divided skirts.",
  ],
  jhps: [
    "https://www.jhpublicschool.com/uniform/",
    "The primary guide shows a light shirt with shorts or a pinafore. Secondary pupils switch to trousers with a shirt or tunic. Senior secondary outfits have a blue top.",
    "Check the school’s illustrated chart for the belt, footwear and the exact combination for each stage.",
  ],
  sancta: [
    "https://innovinc.in/collections/serilingampally",
    "The shop linked by the school lists uniform shirts, shorts, track pants and house T-shirts.",
    "The collection also includes socks, Velcro shoes and jackets. Check your child’s house and class before choosing colours.",
  ],
};

const recommendedChecks = {
  army: [
    "White shirt",
    "Grey shorts",
    "Grey trousers",
    "Grey skirt",
    "Tie",
    "House T-shirt",
    "Tracksuit",
    "Black shoes",
    "White shoes",
    "Steel-grey socks",
    "White socks",
    "Hair bands / ribbons",
  ],
  hps: [
    "Khaki shirt",
    "Khaki shorts",
    "Khaki trousers",
    "Cream blouse",
    "Olive pinafore",
    "Cycling shorts",
    "Belt",
    "Navy cardigan",
    "White PT shirt",
    "House shorts",
    "Black shoes",
    "White shoes",
    "Khaki socks",
    "White socks",
  ],
  ram: [
    "Khaki shirt",
    "Khaki shorts",
    "Khaki trousers",
    "Cream blouse",
    "Olive pinafore",
    "Black belt",
    "Black shoes",
    "Khaki socks",
    "White socks",
    "PT shirt",
    "House shorts",
    "Divided skirt",
  ],
  sancta: ["Uniform shirt", "Shorts", "Track pants", "House T-shirt", "Socks", "Velcro shoes", "Jacket"],
  jhps: ["Shirt", "Shorts", "Trousers", "Pinafore", "Tunic", "Belt", "Shoes", "Socks"],
};
const basics = [
  "Shirt",
  "Trousers",
  "Shorts",
  "Skirt",
  "Pinafore",
  "Tie",
  "Sweater",
  "Blazer",
  "PE kit",
  "Shoes",
  "Socks",
  "Belt",
  "Ribbons",
];
function KitPlanner({ school }) {
  const options = [
    ...(recommendedChecks[school.id] || basics),
    "School bag",
    "ID holder",
    "Water bottle",
    "Lunch bag",
    "Cap",
    "Handkerchief",
  ];
  const key = "uniform-list:" + (school.id || school._id);
  const [checked, update] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      return Array.isArray(saved) ? options.filter((item) => saved.includes(item)) : [];
    } catch {
      return [];
    }
  });
  function save(next) {
    update(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Keep the list usable in memory. */
    }
  }
  return (
    <details className="kit-planner">
      <summary>My kit checklist · {checked.length} selected</summary>
      <p>
        Tick the pieces you need for this campus. These are planning suggestions including optional
        accessories. Check your class list before buying.
      </p>
      <div>
        {options.map((label) => (
          <label key={label}>
            <input
              type="checkbox"
              checked={checked.includes(label)}
              onChange={(e) =>
                save(e.target.checked ? [...checked, label] : checked.filter((x) => x !== label))
              }
            />
            {label}
          </label>
        ))}
      </div>
      <button disabled={!checked.length} onClick={() => save([])}>
        Clear checklist
      </button>
    </details>
  );
}

function SchoolSheet({ school, close, chooseSchool }) {
  const dialog = useRef(null);
  const [items, set] = useState(null);
  const guide = guides[school.id];
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    const request = new AbortController();
    if (school._id)
      api
        .get("/products", { params: { school: school._id, limit: 100 }, signal: request.signal })
        .then(({ data }) => set(data.products))
        .catch(() => {
          if (!request.signal.aborted) set(false);
        });
    return () => {
      request.abort();
    };
  }, [school._id]);
  return (
    <dialog
      ref={dialog}
      className="school-sheet"
      data-lenis-prevent
      aria-labelledby="school-title"
      onClose={close}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div>
        <button
          className="sheet-close"
          aria-label="Close school details"
          onClick={() => dialog.current.close()}
        >
          ×
        </button>
        <p className="kicker">{school.address}</p>
        <h2 id="school-title">{school.name}</h2>
        {guide ? (
          <>
            <h3>Uniform guide</h3>
            <p>{guide[1]}</p>
            <p>{guide[2]}</p>
            <a href={guide[0]} target="_blank" rel="noreferrer">
              View {school.id === "sancta" ? "supplier collection" : "school guide"} ↗
            </a>
          </>
        ) : (
          <p>
            Check the latest class and house circular with the school before choosing colours, crests or
            accessories.
          </p>
        )}
        <KitPlanner school={school} />
        {school._id ? (
          <>
            <h3>In the store</h3>
            <p>
              Listings are separate from school requirements.{" "}
              {school.id === "hps" &&
                "The white shirt and grey trousers listed here differ from the school’s khaki set."}
            </p>
            <div className="kit-list">
              {items === null ? (
                <span role="status">Loading items…</span>
              ) : !items ? (
                <span role="status">Couldn’t load items. Open the collection to try again.</span>
              ) : !items.length ? (
                <span>No products listed for this campus yet.</span>
              ) : (
                items.map((product) => (
                  <Link key={product._id} to={"/products/" + product._id}>
                    <span className="kit-icon">
                      <ProductImage product={product} />
                    </span>
                    <span>{product.name.replace(school.name, "").trim()}</span>
                    <strong>₹{product.price}</strong>
                  </Link>
                ))
              )}
            </div>
            <button
              className="btn-primary"
              onClick={() => {
                close();
                chooseSchool(school._id);
              }}
            >
              Browse school collection <Arrow />
            </button>
          </>
        ) : (
          <p>
            <strong>Directory only.</strong> No store collection is linked to this campus.
          </p>
        )}
        {school.url && (
          <div className="credits">
            <a href={school.url} target="_blank" rel="noreferrer">
              School website ↗
            </a>
            <a href={school.photo} target="_blank" rel="noreferrer">
              Photo source ↗
            </a>
          </div>
        )}
      </div>
    </dialog>
  );
}

export default function SchoolFinder({ schools, error, chooseSchool }) {
  const [term, search] = useState(""),
    [limit, show] = useState(6),
    [active, open] = useState(null),
    [stock, filter] = useState(false);
  const rows = campuses.map((c) => {
    const match = schools?.find(
      (s) => s.name === c.name && s.address?.toLowerCase().includes(c.area.toLowerCase()),
    );
    return { ...c, address: c.area + ", " + (c.id === "kv" ? "Secunderabad" : "Hyderabad"), ...match };
  });
  const extra = (schools || []).filter((s) => !rows.some((c) => c._id === s._id));
  const query = term.toLowerCase().trim();
  const matches = [...rows, ...extra].filter(
    (c) => (!stock || c._id) && [c.name, c.address, c.id].join(" ").toLowerCase().includes(query),
  );
  return (
    <section className="directory store-width" id="schools">
      <p className="kicker">School directory</p>
      <div className="dir-bar">
        <h2>Find your school</h2>
        <input
          type="search"
          aria-label="Search by school or location"
          placeholder="School name or neighbourhood"
          value={term}
          onChange={(e) => {
            search(e.target.value);
            show(6);
          }}
        />
      </div>
      <div className="dir-bar">
        <label>
          <input
            type="checkbox"
            checked={stock}
            disabled={!schools?.length}
            onChange={(e) => {
              filter(e.target.checked);
              show(6);
            }}
          />{" "}
          With store collections
        </label>
        <span role="status">
          {error
            ? "Store listings unavailable"
            : !schools
              ? "Checking collections…"
              : matches.length + " schools"}
        </span>
      </div>
      <div className="campus-grid">
        {matches.slice(0, limit).map((s) => (
          <button key={s.id || s._id} onClick={() => open(s)}>
            {s.photo && (
              <span className="campus-photo">
                <img
                  width="560"
                  height="350"
                  loading="lazy"
                  decoding="async"
                  src={"/campuses/" + s.id + ".webp"}
                  alt={"School life at " + s.name + " in " + s.area}
                />
              </span>
            )}
            <span className="campus-title">
              {s.name}
              <Arrow />
            </span>
            <span className="campus-line">{s.address}</span>
            <span className="campus-tag">
              {s._id ? "Shop collection" : guides[s.id] ? "Uniform guide" : "School details"}
            </span>
          </button>
        ))}
      </div>
      {!matches.length && (
        <p>
          No schools match.{" "}
          <button
            className="underline"
            onClick={() => {
              search("");
              filter(false);
            }}
          >
            Clear search and filters
          </button>
        </p>
      )}
      {matches.length > limit && (
        <button className="dir-more" onClick={() => show(limit + 6)}>
          Show more schools <span aria-hidden="true">＋</span>
        </button>
      )}
      {active && <SchoolSheet school={active} close={() => open(null)} chooseSchool={chooseSchool} />}
    </section>
  );
}
