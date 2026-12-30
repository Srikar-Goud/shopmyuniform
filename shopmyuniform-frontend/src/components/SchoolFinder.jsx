import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import campuses from "../campuses.json";
import { Arrow } from "./Editorial";
import ProductImage from "./ProductImage";
import api from "../api/axios";
import "./directory.css";

import { DressCode, guides, recommendedChecks, campusFor } from "./DressCode";

function KitPlanner({ school }) {
  const options = [
    ...recommendedChecks[school.id],
    "School bag",
    "ID holder",
    "Water bottle",
    "Lunch bag",
    "Cap",
    "Handkerchief",
  ];
  const key = "uniform-list:" + school.id;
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
        <DressCode school={school} />
        {recommendedChecks[school.id] && <KitPlanner school={school} />}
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
        {school.photo && (
          <div className="credits">
            {guides[school.id] && <a href={school.url} target="_blank" rel="noreferrer">School website ↗</a>}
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
      (s) => campusFor(s)?.id === c.id,
    );
    return { ...c, address: c.area + ", " + (c.id === "kv" ? "Secunderabad" : "Hyderabad"), ...match, id: c.id };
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
              {s._id ? "Shop collection" : guides[s.id] ? "Uniform guide" : "Check dress code"}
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
