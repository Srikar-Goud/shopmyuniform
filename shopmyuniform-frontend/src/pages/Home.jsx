import { Campaign, Rail, Books } from "../components/Editorial";
import SchoolFinder from "../components/SchoolFinder";
import { accessories } from "../components/ProductImage";
import { useMemo, useEffect, useState } from "react";
import { useLocation, useSearchParams, useParams } from "react-router-dom";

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
  const [searchParams, writeParams] = useSearchParams();
  const location = useLocation();

  const [schools, setSchools] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [failed, setFailed] = useState(false);
  const [schoolError, setSchoolError] = useState(false);
  const [pages, setPages] = useState(1);
  const page = Number(searchParams.get("page")) || 1;
  const [searchInput, setSearchInput] = useState("");
  const [retry, again] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const schoolId = user?.school?._id || user?.school || "";
  const setFilters = (next) => {
    setShowSuggestions(false);
    writeParams(typeof next === "function" ? next(filters) : next, {
      replace: true,
      preventScrollReset: true,
    });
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
  }, [filters, page, retry]);

  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) {
      if (location.search || category) document.getElementById("products")?.scrollIntoView();
      return;
    }
    document.getElementById(id)?.scrollIntoView();
    if (id === "search") document.querySelector("#search input")?.focus({ preventScroll: true });
  }, [location.key, location.hash, !!filters]);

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

    document.getElementById("products")?.scrollIntoView();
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

    document.getElementById("products")?.scrollIntoView();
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

    document.getElementById("products")?.scrollIntoView();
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
      <div className="panel-pair">
        <Campaign chooseCategory={chooseCategory} />
        <div className="collection-panel">
          <Rail select={chooseCategory} />
        </div>
      </div>
      <SchoolFinder schools={schools} error={schoolError} chooseSchool={chooseSchool} />
      <Rail
        extras
        select={(value) => {
          const term = accessories.find(([, i]) => i === value)[2];
          setSearchInput(term);
          setFilters({ ...filters, category: "Accessory", q: '"' + term + '"' });
          document.getElementById("products").scrollIntoView();
        }}
      />
      <Books />
      <section id="products" className="store-width py-16">
        <section id="search" className="relative z-20 mb-8">
          <Reveal>
            <div className="rounded-lg bg-white p-4 border border-navy/10">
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
                  aria-label="Filter by school"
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
                  aria-label="Filter by category"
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
            <form
              key={searchParams.toString()}
              className="grid grid-cols-2 gap-3 mt-4 md:grid-cols-6"
              onSubmit={(e) => {
                e.preventDefault();
                setFilters({ ...filters, ...Object.fromEntries(new FormData(e.currentTarget)) });
              }}
            >
              <select aria-label="Gender" className="input-field" name="gender" defaultValue={filters.gender}>
                <option value="">All genders</option>
                {["boy", "girl", "unisex"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              {["size", "min", "max"].map((name, i) => (
                <input
                  key={name}
                  className="input-field"
                  type={i ? "number" : "text"}
                  min="0"
                  placeholder={["Exact size", "Min ₹", "Max ₹"][i]}
                  aria-label={name}
                  name={name}
                  defaultValue={filters[name]}
                />
              ))}
              <select className="input-field" aria-label="Sort" name="sort" defaultValue={filters.sort}>
                <option value="">Newest</option>
                <option value="low">Price ↑</option>
                <option value="high">Price ↓</option>
              </select>
              <button className="btn-primary">Apply</button>
            </form>
          </Reveal>
        </section>

        <Reveal>
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="section-label">Our collection</p>

              <h2 className="section-title">
                {filters.q
                  ? `Search results for “${filters.q.replace(/^"|"$/g, "")}”`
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
                  writeParams({ ...filters, page: page + step }, { replace: true });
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
