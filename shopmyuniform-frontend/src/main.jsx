import "@fontsource-variable/dm-sans";
import "@fontsource-variable/source-serif-4/standard.css";
import "@fontsource-variable/source-serif-4/standard-italic.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import "./index.css";
import "./store.css";

function AccountStore() {
  const { user } = useAuth();
  return (
    <CartProvider key={user?._id || "guest"}>
      <App />
    </CartProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AccountStore />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
import "./experience.css";
import "./pages/lookbook.css";
