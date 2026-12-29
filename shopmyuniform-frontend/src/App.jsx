import { lazy, Suspense } from "react";
import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { StoreMotion, ease } from "./components/Motion";
const Lookbook = lazy(() => import("./pages/Lookbook"));
const Admin = lazy(() => import("./pages/Admin"));
import { useLayoutEffect } from "react";
import {
  Routes,
  Route,
  useLocation,
  useNavigationType,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import ChatWidget from "./components/ChatWidget";
import ProtectedRoute from "./components/ProtectedRoute";
import { Help, Saved } from "./pages/Help";
import Footer from "./components/Footer";

import Home from "./pages/Home";
const Recover = lazy(() => import("./pages/Recover"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ProfileSetup = lazy(() => import("./pages/ProfileSetup"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Orders = lazy(() => import("./pages/Orders"));
const OrderDetail = lazy(() => import("./pages/OrderDetail"));

export default function App() {
  const { pathname, search } = useLocation();
  useLayoutEffect(() => {
    const title =
      (pathname === "/hero" && "The school lookbook") ||
      new URLSearchParams(search).get("category") ||
      pathname.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ") ||
      "Schoolwear, redefined";
    const page = pathname.startsWith("/products/")
      ? "School essentials"
      : title[0].toUpperCase() + title.slice(1);
    document.title = page + " · ShopMyUniform";
    const meta = document.querySelector('meta[name="description"]');
    if (meta)
      meta.content =
        page +
        " — Find school uniforms, sizes, accessories and order information with ShopMyUniform.";
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = new URL(pathname, location.origin).href;
    if (!pathname.startsWith("/products/"))
      document.querySelector('script[type="application/ld+json"]')?.remove();
  }, [pathname, search]);
  const reduced = useReducedMotion();
  const direction = useNavigationType();
  useLayoutEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return (
    <div
      className={
        "min-h-screen bg-cream" + (pathname === "/hero" ? " editorial" : "")
      }
    >
      <a className="skip" href="#content">
        Skip to content
      </a>
      <Navbar />
      <StoreMotion />
      <MotionConfig reducedMotion="user">
        <motion.main
          id="content"
          tabIndex={-1}
          initial={
            reduced || pathname === "/" || pathname === "/admin"
              ? false
              : { x: direction === "POP" ? -24 : 24, opacity: 0 }
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease }}
          key={pathname}
          className={direction === "POP" ? "page back" : "page"}
        >
          <Suspense
            fallback={
              <p className="p-10" role="status">
                Loading…
              </p>
            }
          >
            <Routes>
              <Route path="/category/:category" element={<Home />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute>
                    <Admin />
                  </ProtectedRoute>
                }
              />
              <Route path="/help/:topic" element={<Help />} />
              <Route path="/saved" element={<Saved />} />
              <Route
                path="*"
                element={
                  <div className="p-12">
                    Page unavailable. <a href="/">Return to store</a>
                  </div>
                }
              />
              <Route path="/hero" element={<Lookbook />} />
              <Route path="/" element={<Home />} />

              <Route path="/recover" element={<Recover />} />
              <Route path="/login" element={<Login />} />

              <Route path="/register" element={<Register />} />

              <Route path="/products/:id" element={<ProductDetail />} />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfileSetup />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/cart"
                element={
                  <ProtectedRoute>
                    <Cart />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/checkout"
                element={
                  <ProtectedRoute>
                    <Checkout />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/orders"
                element={
                  <ProtectedRoute>
                    <Orders />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/orders/:id"
                element={
                  <ProtectedRoute>
                    <OrderDetail />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </motion.main>
      </MotionConfig>

      <Footer />

      {pathname !== "/hero" && <ChatWidget />}
    </div>
  );
}
