import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { StoreMotion, ease } from "./components/Motion";
import Admin from "./pages/Admin";
import { useLayoutEffect } from "react";
import { Routes, Route, useLocation, useNavigationType } from "react-router-dom";

import Navbar from "./components/Navbar";
import ChatWidget from "./components/ChatWidget";
import ProtectedRoute from "./components/ProtectedRoute";
import { Help, Saved } from "./pages/Help";
import Footer from "./components/Footer";

import Home from "./pages/Home";
import Recover from "./pages/Recover";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProfileSetup from "./pages/ProfileSetup";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";

export default function App() {
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const direction = useNavigationType();
  useLayoutEffect(() => {
    if (!window.location.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return (
    <div className="min-h-screen bg-cream">
      <Navbar />
      <StoreMotion />
      <MotionConfig reducedMotion="user">
        <motion.main
          initial={
            reduced || pathname === "/admin" ? false : { x: direction === "POP" ? -24 : 24, opacity: 0 }
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease }}
          key={pathname}
          className={direction === "POP" ? "page back" : "page"}
        >
          <Routes>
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
        </motion.main>
      </MotionConfig>

      <Footer />

      <ChatWidget />
    </div>
  );
}
