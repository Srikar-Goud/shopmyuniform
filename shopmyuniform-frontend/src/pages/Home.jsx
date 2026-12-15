import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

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
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const [schools, setSchools] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [expanded, setExpanded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [schoolError, setSchoolError] = useState(false);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [filters, updateFilters] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const schoolId = user?.school?._id || user?.school || "";
  const setFilters = (next) => {
    setPage(1);
    setShowSuggestions(false);
    updateFilters(next);
  };
  useEffect(() => {
    const q = searchParams.get("q") || "";
    setSearchInput(q);
    setFilters({
      q,
      school: searchParams.get("school") ?? schoolId,
      category: searchParams.get("category") || "",
    });
  }, [searchParams, schoolId]);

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
    setFailed(false);
    api
      .get("/products", { params: { ...filters, page }, signal: controller.signal })
      .then(({ data }) => {
        setProducts(data.products);
        setPages(data.pages);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filters, page]);

  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) {
      window.scrollTo(0, 0);
      return;
    }
    document.getElementById(id)?.scrollIntoView();
    if (id === "search") document.querySelector("#search input")?.focus({ preventScroll: true });
  }, [location.key, location.hash, !!filters]);

  if (!filters) return null;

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
    ? products.filter(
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

    setTimeout(() => {
      document.getElementById("products")?.scrollIntoView();
    }, 100);
  };

  // --------------------------------------------------
  // SEARCH ENTER
  // --------------------------------------------------
  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter") {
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

    setTimeout(() => {
      document.getElementById("products")?.scrollIntoView();
    }, 100);
  };

  // --------------------------------------------------
  // SCHOOL
  // --------------------------------------------------
  const chooseSchool = (schoolId) => {
    setSearchInput("");

    setFilters((f) => ({
      ...f,
      school: schoolId,
      category: "",
      q: "",
    }));

    setTimeout(() => {
      document.getElementById("products")?.scrollIntoView();
    }, 100);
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

  return (
    <div className="store">
      <section className="morning">
        <img
          fetchPriority="high"
          src="/school-morning.webp"
          alt="Two students in white shirts and green ties walking to school"
        />
        <div className="store-width">
          <div className="intro">
            <div className="eyebrow">
              <svg
                width="25"
                viewBox="0 0 32 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              >
                <path d="M1 8 16 2l15 6-15 6ZM7 11v7q9 6 18 0v-7M30 9v10" />
              </svg>
              Back to school
            </div>
            <h1>
              School uniforms,
              <br />
              <em>
                made simple.
                <svg viewBox="0 0 380 23" fill="none" aria-hidden="true">
                  <path
                    d="M4 18 Q164 -6 374 13 Q245 6 122 19"
                    stroke="#f5b632"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </em>
            </h1>
            <p>Find your school’s uniforms, shoes and accessories, all in one place.</p>
            <div className="hero-links">
              <a href="#schools">
                <IconSchool className="w-5" />
                Find my school
              </a>
              <a href="#products" onClick={() => chooseSchool("")}>
                Shop all <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="store-width collections" id="categories">
        <div className="collection-heading">
          <h2>Shop by category</h2>
          <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
            {expanded ? "Show less" : "View all"} <span aria-hidden="true">{expanded ? "↑" : "→"}</span>
          </button>
        </div>
        <div className="category-list">
          {CATEGORIES.slice(0, expanded ? 10 : 5).map(({ name, value }, i) => (
            <button
              key={value}
              onClick={() => chooseCategory(value)}
              style={{ animationDelay: (i % 5) * 55 + "ms" }}
            >
              <span style={{ backgroundPosition: (i % 5) * 25 + "% " + (i < 5 ? 0 : 100) + "%" }} />
              {name}
            </button>
          ))}
        </div>
      </section>

      <section id="schools" className="bg-navy py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Reveal>
            <div className="mb-8">
              <p className="section-label">School collection</p>

              <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                Find uniforms for your school
              </h2>

              <p className="mt-2 max-w-xl text-sm text-white/60">
                Select your school and we'll show you the uniforms available for it.
              </p>
            </div>
          </Reveal>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(schoolError || !schools?.length) && (
              <p className="text-white">
                {schoolError
                  ? "Schools are unavailable. Please reload to retry."
                  : schools
                    ? "No schools listed yet."
                    : "Loading schools…"}
              </p>
            )}
            {schools?.map((school, i) => (
              <Reveal key={school._id} delay={i * 60}>
                <button onClick={() => chooseSchool(school._id)} className="school-card group w-full">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-mustard/15 text-mustard transition group-hover:scale-110">
                    <IconSchool className="h-6 w-6" />
                  </div>

                  <h3 className="mt-4 text-left font-semibold text-white">{school.name}</h3>

                  <p className="mt-1 text-left text-xs text-white/50">{school.address}</p>

                  <p className="mt-4 text-left text-xs font-semibold text-mustard">View uniforms →</p>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ==================================================
          PRODUCTS
      ================================================== */}
      <section id="products" className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <section id="search" className="relative z-20 mb-8">
          <Reveal>
            <div className="mx-auto max-w-6xl rounded-lg bg-white p-4 shadow-lg">
              <div className="grid gap-3 md:grid-cols-[1fr_240px_200px]">
                {/* SEARCH INPUT */}
                <div className="relative">
                  {/* SEARCH ICON */}
                  <div className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2">
                    <IconSearch className="h-5 w-5 text-navy-dark/45" />
                  </div>

                  <input
                    type="text"
                    aria-label="Search products"
                    maxLength={120}
                    className="input-field w-full !pl-12 !pr-10"
                    placeholder="Search products, e.g. white shirt"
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
                              onClick={() => applySearch(product.name)}
                              className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left transition hover:bg-navy/5"
                            >
                              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-mustard/15 text-navy">
                                <IconShirt className="h-5 w-5" />
                              </span>

                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-navy-dark">
                                  {product.name}
                                </p>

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

                            <p className="mt-1 text-xs text-navy-dark/40">
                              Search the full product collection
                            </p>
                          </div>
                        )}
                    </div>
                  )}
                </div>

                {/* SCHOOL FILTER */}
                <select
                  className="input-field"
                  value={filters.school}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      school: e.target.value,
                    })
                  }
                >
                  <option value="">All schools</option>

                  {schools?.map((school) => (
                    <option key={school._id} value={school._id}>
                      {school.name}
                    </option>
                  ))}
                </select>

                {/* CATEGORY FILTER */}
                <select
                  className="input-field"
                  value={filters.category}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      category: e.target.value,
                    })
                  }
                >
                  <option value="">All categories</option>

                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </Reveal>
        </section>

        <Reveal>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="section-label">Our collection</p>

              <h2 className="section-title">
                {filters.q
                  ? `Search results for "${filters.q}"`
                  : filters.category
                    ? `${filters.category} collection`
                    : "Popular uniforms"}
              </h2>
            </div>

            <span className="rounded-full bg-navy/5 px-4 py-2 text-xs font-semibold text-navy-dark/60">
              {pages > 1 ? `Page ${page} of ${pages}` : failed || loading ? "—" : `${products.length} items`}
            </span>
          </div>
        </Reveal>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((item) => (
              <div key={item} className="h-80 animate-pulse rounded-md bg-navy/5" />
            ))}
          </div>
        ) : failed ? (
          <div className="text-center">
            Couldn’t load products.{" "}
            <button className="underline" onClick={() => updateFilters({ ...filters })}>
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-lg bg-white py-20 text-center">
            <IconEmpty className="mx-auto h-12 w-12 text-navy-dark/20" />

            <h3 className="mt-4 font-semibold text-navy-dark">No products found</h3>

            <p className="mt-2 text-sm text-navy-dark/50">Try another school, category, or search.</p>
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

        {!loading && !failed && pages > 1 && (
          <div className="mt-8 flex justify-center gap-4">
            {[-1, 1].map((step) => (
              <button
                key={step}
                className="btn-primary"
                disabled={page + step < 1 || page + step > pages}
                onClick={() => {
                  setPage(page + step);
                  document.getElementById("products").scrollIntoView();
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
