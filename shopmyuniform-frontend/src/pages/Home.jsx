import { CollectionGuide } from "../components/DressCode";
import { Campaign, Rail, Books } from "../components/Editorial";
import CollectionPicker from "../components/CollectionPicker";
import SchoolFinder from "../components/SchoolFinder";
import ProductImage, { accessories } from "../components/ProductImage";
import { useMemo, useEffect, useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams, useParams } from "react-router-dom";

import "./catalog.css";
import api from "../api/axios";
import ProductCard from "../components/ProductCard";
import Reveal from "../components/Reveal";
import { useAuth } from "../context/AuthContext";
import {
  IconSearch,
  IconSchool,
  IconRuler,
  IconHeadset,
  IconEmpty,
  IconShirt,
  IconTrousers,
  IconDress,
  IconTie,
  IconJacket,
  IconShoe,
  IconRun,
  IconBag,
} from "../components/Icons";

const CATEGORIES = [
  { name: "Shirts", value: "Shirt", Icon: IconShirt },
  { name: "Trousers", value: "Trousers", Icon: IconTrousers },
  { name: "Skirts", value: "Skirt", Icon: IconDress },
  { name: "Sweaters", value: "Sweater", Icon: IconJacket },
  { name: "Shoes", value: "Shoes", Icon: IconShoe },
  { name: "Pinafores", value: "Pinafore", Icon: IconDress },
  { name: "Ties", value: "Tie", Icon: IconTie },
  { name: "Blazers", value: "Blazer", Icon: IconJacket },
  { name: "PE Kits", value: "PE Kit", Icon: IconRun },
  { name: "Accessories", value: "Accessory", Icon: IconBag },
];

export default function Home() {
  const { category } = useParams();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const standalone = location.pathname !== "/";
  const [expanded, expand] = useState(false);
  const [total, setTotal] = useState(0);
  const [preview, setPreview] = useState([]);
  const [slow, setSlow] = useState(false);

  const [schools, setSchools] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);
  const [schoolError, setSchoolError] = useState(false);
  const [pages, setPages] = useState(1);
  const page = Math.max(1, Math.min(10000, parseInt(searchParams.get("page"), 10) || 1));
  const [searchInput, setSearchInput] = useState("");
  const [retry, again] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const schoolId = user?.school?._id || user?.school || "";
  const setFilters = (next) => {
    setShowSuggestions(false);
    const values = typeof next === "function" ? next(filters) : next;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values)) {
      if (value || (key === "school" && schoolId)) params.set(key, value);
    }

    const slug = CATEGORIES.find((c) => c.value === values.category)
      ?.value.toLowerCase()
      .replaceAll(" ", "-");
    params.delete("category");
    navigate(
      { pathname: slug ? "/category/" + slug : "/shop", search: params.toString() },
      { replace: standalone },
    );
  };
  useEffect(() => {
    const q = searchParams.get("q") || "";
    setSearchInput(q);
  }, [searchParams]);
  const filters = useMemo(() => {
    const q = searchParams.get("q") || "";
    return {
      ...Object.fromEntries(
        ["size", "min", "max", "sort", "gender"].map((k) => [k, searchParams.get(k) || ""]),
      ),
      q,
      school: searchParams.get("school") ?? schoolId,
      category:
        searchParams.get("category") ??
        CATEGORIES.find((c) => c.value.toLowerCase().replaceAll(" ", "-") === category)?.value ??
        "",
    };
  }, [searchParams, schoolId, category]);

  // --------------------------------------------------
  // LOAD SCHOOLS
  // --------------------------------------------------
  useEffect(() => {
    api
      .get("/schools")
      .then(({ data }) => {
        setSchools(data.schools || []);
      })
      .catch((err) => {
        console.error("Failed to load schools:", err);
        setSchoolError(true);
      });
  }, []);

  // --------------------------------------------------
  useEffect(() => {
    if (!filters) return;
    const controller = new AbortController();
    setLoading(true);
    setSlow(false);
    const delay = setTimeout(() => setSlow(true), 1200);
    setFailed(false);
    const sort = filters.sort || (filters.category || filters.q ? "" : "featured");
    const request = (order) =>
      api.get("/products", { params: { ...filters, sort: order, page }, signal: controller.signal });
    request(sort)
      .catch(error => {
        // A rolling API deployment may still have replicas with price sorting only.
        if (error.response?.status === 400 && ["featured", "newest"].includes(sort)) return request("");
        throw error;
      })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setTotal(data.total);
        setProducts(data.products);
        setPages(data.pages);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        clearTimeout(delay);
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [filters, page, retry]);

  useEffect(() => {
    if (
      !loading ||
      !slow ||
      preview.length ||
      filters.q ||
      filters.gender ||
      filters.size ||
      filters.sort ||
      filters.min ||
      filters.max
    )
      return;
    const controller = new AbortController();
    fetch("/catalog-preview.json", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (Array.isArray(rows)) setPreview(rows);
      })
      .catch(() => {
        /* Skeletons remain usable when previews are unavailable. */
      });
    return () => controller.abort();
  }, [slow, loading, preview.length, filters]);

  useEffect(() => {
    const id = location.hash.slice(1);
    if (standalone) {
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (id || location.search) {
      document.getElementById(id || "products")?.scrollIntoView();
    }
    if (id === "search") document.querySelector("#search input")?.focus({ preventScroll: true });
  }, [location.key, standalone]);

  const [suggestions, suggest] = useState([]);
  useEffect(() => {
    const q = searchInput.trim();
    suggest([]);
    if (!showSuggestions || q.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () =>
        api
          .get("/products", { signal: controller.signal, params: { q, school: filters?.school, limit: 5 } })
          .then(({ data }) => suggest(data.products))
          .catch(() => {}),
      250,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput, showSuggestions, filters?.school]);

  // SEARCH SUGGESTIONS
  // --------------------------------------------------
  const searchText = searchInput.trim().toLowerCase();

  const matchingCategories = searchText
    ? CATEGORIES.filter((category) => category.name.toLowerCase().includes(searchText))
    : [];

  const matchingSchools = searchText
    ? (schools || []).filter(
        (school) =>
          school.name.toLowerCase().includes(searchText) ||
          school.address?.toLowerCase().includes(searchText),
      )
    : [];

  const matchingProducts = searchText
    ? (suggestions.length ? suggestions : products).filter(
        (product) =>
          product.name?.toLowerCase().includes(searchText) ||
          product.description?.toLowerCase().includes(searchText) ||
          product.category?.toLowerCase().includes(searchText),
      )
    : [];

  // --------------------------------------------------
  // APPLY SEARCH
  // --------------------------------------------------
  const applySearch = (query) => {
    const value = query.trim();
    setSearchInput(value);

    if (!value) {
      setFilters((f) => ({
        ...f,
        q: "",
      }));

      setShowSuggestions(false);
      return;
    }

    setFilters((f) => ({
      ...f,
      q: value,
    }));

    setShowSuggestions(false);
  };

  // --------------------------------------------------
  // SEARCH ENTER
  // --------------------------------------------------
  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      applySearch(searchInput);
    }

    if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  // --------------------------------------------------
  // CATEGORY
  // --------------------------------------------------
  const chooseCategory = (category) => {
    setSearchInput("");

    setFilters((f) => ({
      ...f,
      category,
      q: "",
    }));
  };

  // --------------------------------------------------
  // SCHOOL
  // --------------------------------------------------
  const chooseSchool = (schoolId) => {
    setSearchInput("");

    setFilters((f) => ({
      ...f,
      school: schoolId,
      size: "",
      gender: "",
      min: "",
      max: "",
      category: "",
      q: "",
    }));
  };

  // --------------------------------------------------
  // CLEAR SEARCH
  // --------------------------------------------------
  const clearSearch = () => {
    setSearchInput("");

    setFilters((f) => ({
      ...f,
      q: "",
    }));

    setShowSuggestions(false);
  };

  const school = schools?.find((s) => s._id === filters.school);
  const active = ["school", "category", "gender", "size", "min", "max", "q", "sort"].filter(
    (k) => filters[k],
  );
  const showTags = active.length > 1 || (active.length === 1 && active[0] !== "category");
  const reset = () => {
    setSearchInput("");
    expand(false);
    setFilters({ school: "" });
  };
  const heading = filters.q
    ? "Search results"
    : CATEGORIES.find((c) => c.value === filters.category)?.name || school?.name || "All uniforms";
  const Heading = standalone ? "h1" : "h2";
  const samples = active.some((key) => !["school", "category"].includes(key))
    ? []
    : preview
        .filter(
          (p) =>
            (!filters.category || p.category === filters.category) &&
            (!filters.school || p.school?._id === filters.school),
        )
        .slice((page - 1) * 20, page * 20);
  return (
    <div className="store">
      {!standalone && (
        <>
          <div className="panel-pair">
            <Campaign chooseCategory={chooseCategory} />
            <div className="collection-panel">
              <Rail select={chooseCategory} />
            </div>
          </div>
          <CollectionPicker />
          <SchoolFinder schools={schools} error={schoolError} chooseSchool={chooseSchool} />
          <Rail
            extras
            select={(value) => {
              const term = accessories.find(([, i]) => i === value)[2];
              setSearchInput(term);
              setFilters({ ...filters, category: "Accessory", q: '"' + term + '"' });
            }}
          />
          <Books />
        </>
      )}
      <section id="products" className="store-width catalog">
        {standalone && (
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/shop">Shop</Link>
          </nav>
        )}
        <CollectionGuide school={school} />
        <div className="catalog-title">
          <Heading>{heading}</Heading>
          <span role="status">
            {loading
              ? slow && samples.length
                ? "Preview"
                : slow
                  ? "Connecting…"
                  : "Loading…"
              : failed
                ? ""
                : total + " " + (total === 1 ? "item" : "items")}
          </span>
        </div>
        <p className="catalog-note">AI-generated examples show the fit and style where product photos are unavailable. Check your school’s colours and crest before ordering.</p>
        <section id="search" className="relative z-20">
          <div className="shop-tools">
            {/* SEARCH INPUT */}
            <div
              className="relative search-box"
              onMouseDown={(event) => {
                if (event.target.closest("button")) event.preventDefault();
              }}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setShowSuggestions(false);
              }}
            >
              {/* SEARCH ICON */}
              <div className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2">
                <IconSearch className="h-5 w-5 text-navy-dark/45" />
              </div>

              <input
                type="text"
                aria-label="Search products"
                maxLength={120}
                className="input-field w-full !pl-12 !pr-10"
                placeholder="Search the collection"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => {
                  if (searchInput.trim()) {
                    setShowSuggestions(true);
                  }
                }}
                onKeyDown={handleSearchKeyDown}
              />

              {/* CLEAR BUTTON */}
              {searchInput && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-3 top-1/2 z-10 -translate-y-1/2 text-lg text-navy-dark/40 transition hover:text-navy-dark"
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}

              {/* SEARCH SUGGESTIONS */}
              {showSuggestions && searchText && (
                <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-lg border border-navy/10 bg-white shadow-xl">
                  {/* CATEGORY MATCHES */}
                  {matchingCategories.length > 0 && (
                    <div className="p-2">
                      <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-navy-dark/40">
                        Categories
                      </p>

                      {matchingCategories.map((category) => {
                        const CategoryIcon = category.Icon;

                        return (
                          <button
                            key={category.value}
                            type="button"
                            onClick={() => chooseCategory(category.value)}
                            className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left transition hover:bg-navy/5"
                          >
                            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-mustard/15 text-navy">
                              <CategoryIcon className="h-5 w-5" />
                            </span>

                            <div>
                              <p className="text-sm font-semibold text-navy-dark">{category.name}</p>

                              <p className="text-xs text-navy-dark/40">Browse {category.name}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* SCHOOL MATCHES */}
                  {matchingSchools.length > 0 && (
                    <div className="border-t border-navy/10 p-2">
                      <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-navy-dark/40">
                        Schools
                      </p>

                      {matchingSchools.slice(0, 5).map((school) => (
                        <button
                          key={school._id}
                          type="button"
                          onClick={() => chooseSchool(school._id)}
                          className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left transition hover:bg-navy/5"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-navy/5 text-navy">
                            <IconSchool className="h-5 w-5" />
                          </span>

                          <div>
                            <p className="text-sm font-semibold text-navy-dark">{school.name}</p>

                            <p className="text-xs text-navy-dark/40">{school.address}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* PRODUCT MATCHES */}
                  {matchingProducts.length > 0 && (
                    <div className="border-t border-navy/10 p-2">
                      <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-navy-dark/40">
                        Products
                      </p>

                      {matchingProducts.slice(0, 5).map((product) => (
                        <button
                          key={product._id}
                          type="button"
                          onClick={() =>
                            navigate("/products/" + product._id, { state: { preview: product } })
                          }
                          className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left transition hover:bg-navy/5"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-mustard/15 text-navy">
                            <IconShirt className="h-5 w-5" />
                          </span>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-navy-dark">{product.name}</p>

                            <p className="text-xs text-navy-dark/40">{product.category}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* NOTHING FOUND */}
                  {matchingCategories.length === 0 &&
                    matchingSchools.length === 0 &&
                    matchingProducts.length === 0 && (
                      <div className="px-4 py-6 text-center">
                        <IconSearch className="mx-auto h-6 w-6 text-navy-dark/20" />

                        <p className="mt-2 text-sm font-medium text-navy-dark">Press Enter to search</p>

                        <p className="mt-1 text-xs text-navy-dark/40">Search the full product collection</p>
                      </div>
                    )}
                </div>
              )}
            </div>

            <button
              className="filter-toggle"
              aria-controls="refine"
              aria-expanded={expanded}
              onClick={() => expand(!expanded)}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <path d="M2 7h6m5 0h9M2 17h10m5 0h5" />
                <circle cx="10" cy="7" r="2.5" />
                <circle cx="15" cy="17" r="2.5" />
              </svg>
              {expanded ? "Close" : "Filters"}
            </button>
            <select
              className="input-field"
              aria-label="Sort"
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            >
              <option value="">{filters.category || filters.q ? "Newest" : "Featured"}</option>
              {(!filters.category && !filters.q || filters.sort === "newest") && <option value="newest">Newest first</option>}
              <option value="low">Price ↑</option>
              <option value="high">Price ↓</option>
            </select>
          </div>
          {showTags && (
            <div className="applied">
              {active.map((k) => {
                const label =
                  {
                    school: school?.name || "Selected school",
                    q: filters.q.replace(/^"|"$/g, ""),
                    size: "Size " + filters.size,
                    min: "From ₹" + filters.min,
                    max: "Up to ₹" + filters.max,
                    sort: filters.sort === "newest" ? "Newest" : filters.sort === "low" ? "Price ↑" : "Price ↓",
                  }[k] || filters[k];
                return (
                  <button
                    key={k}
                    aria-label={"Remove " + label}
                    onClick={() => setFilters({ ...filters, [k]: "" })}
                  >
                    {label} <span aria-hidden="true">×</span>
                  </button>
                );
              })}
              {active.length > 1 && (
                <button className="reset-all" onClick={reset}>
                  Clear all
                </button>
              )}
            </div>
          )}
          <form
            id="refine"
            hidden={!expanded}
            key={location.key}
            onSubmit={(e) => {
              e.preventDefault();
              const fields = Object.fromEntries(new FormData(e.currentTarget));
              setFilters({ ...filters, ...fields, q: searchInput.trim() });
              expand(false);
            }}
          >
            <label>
              School
              <select
                name="school"
                className="input-field"
                aria-label="Filter by school"
                defaultValue={filters.school}
              >
                <option value="">All schools</option>
                {filters.school && !school && <option value={filters.school}>Selected school</option>}
                {schools?.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name} · {s.address?.split(",")[0]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Category
              <select
                className="input-field"
                aria-label="Filter by category"
                name="category"
                defaultValue={filters.category}
              >
                <option value="">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Gender
              <select className="input-field" name="gender" defaultValue={filters.gender}>
                <option value="">All genders</option>
                {["boy", "girl", "unisex"].map((v) => (
                  <option key={v} value={v}>
                    {v[0].toUpperCase() + v.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Size
              <input
                className="input-field"
                name="size"
                defaultValue={filters.size}
                placeholder="Exact size"
                maxLength={120}
              />
            </label>
            {["min", "max"].map((key, i) => (
              <label key={key}>
                {i ? "Maximum ₹" : "Minimum ₹"}
                <input
                  className="input-field"
                  type="number"
                  name={key}
                  min="0"
                  max="99999999"
                  defaultValue={filters[key]}
                  onInput={(e) => {
                    const { min, max } = e.currentTarget.form.elements;
                    max.setCustomValidity(
                      min.value && max.value && Number(min.value) > Number(max.value)
                        ? "Maximum must be at least the minimum."
                        : "",
                    );
                  }}
                />
              </label>
            ))}
            <div>
              <button type="button" className="underline" onClick={reset}>
                Reset
              </button>
              <button className="btn-primary">Apply filters</button>
            </div>
          </form>
        </section>
        {loading && slow && samples.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {samples.map((p) => (
              <Link key={p._id} className="sample" to={"/products/" + p._id}>
                <div className="product-card flex items-center justify-center">
                  <ProductImage product={p} />
                </div>
                <h3>{p.name}</h3>
                <small>Checking price and sizes…</small>
              </Link>
            ))}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
              <div key={item} className="h-80 skeleton rounded-md bg-navy/5" />
            ))}
          </div>
        ) : failed ? (
          <div className="text-center">
            Couldn’t load products.{" "}
            <button className="underline" onClick={() => again((n) => n + 1)}>
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-lg bg-white py-20 text-center">
            <IconEmpty className="mx-auto h-12 w-12 text-navy-dark/20" />

            <h3 className="mt-4 font-semibold text-navy-dark">No products found</h3>

            <p className="mt-2 text-sm text-navy-dark/50">Try another school, category, or search.</p>
            <button onClick={reset} className="btn-primary mt-4">
              View all products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product, i) => (
              <Reveal key={product._id} delay={(i % 4) * 60}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
        )}

        {!loading && !failed && pages > 1 && page <= pages && (
          <div className="mt-8 flex justify-center gap-4">
            <span className="self-center text-sm">
              {page} / {pages}
            </span>
            {[-1, 1].map((step) => (
              <button
                style={{ order: step }}
                key={step}
                className="btn-primary"
                disabled={page + step < 1 || page + step > pages}
                onClick={() => {
                  setFilters({ ...filters, page: page + step });
                }}
              >
                {step < 0 ? "Previous" : "Next"}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* ==================================================
          TRUST STRIP
      ================================================== */}
      <section className="border-y border-navy/10 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:grid-cols-3 sm:px-8">
          <Reveal>
            <IconSchool className="h-7 w-7 text-navy" />

            <h3 className="mt-3 font-semibold text-navy-dark">School-specific</h3>

            <p className="mt-1 text-sm text-navy-dark/50">Find uniforms matched to your child's school.</p>
          </Reveal>

          <Reveal delay={80}>
            <IconRuler className="h-7 w-7 text-navy" />

            <h3 className="mt-3 font-semibold text-navy-dark">Size guidance</h3>

            <p className="mt-1 text-sm text-navy-dark/50">
              Choose confidently with practical size information.
            </p>
          </Reveal>

          <Reveal delay={160}>
            <IconHeadset className="h-7 w-7 text-navy" />

            <h3 className="mt-3 font-semibold text-navy-dark">AI support</h3>

            <p className="mt-1 text-sm text-navy-dark/50">
              Ask about products, sizing, orders, delivery and returns.
            </p>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
