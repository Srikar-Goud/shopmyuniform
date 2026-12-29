import { useState, useRef } from "react";
import { Skeleton, EmptyCart } from "../components/Placeholder";
import Hold from "../components/Hold";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Checkout() {
  const { user } = useAuth();
  const { loading, pending, failed, cart, total, refreshCart } = useCart();
  const navigate = useNavigate();

  const [address, setAddress] = useState({
    phone: user?.phone || "",
    line1: user?.address?.line1 || "",
    city: user?.address?.city || "",
    state: user?.address?.state || "",
    pincode: user?.address?.pincode || "",
  });
  const [method, choose] = useState("");
  const storageKey = "checkout:" + user._id + ":" + cart._id + ":" + cart.__v;
  const key = useRef(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");

  const items = cart.items || [];

  const placeOrder = async (e) => {
    e.preventDefault();
    if (placing || pending || !e.nativeEvent.submitter?.hasAttribute("data-confirmed")) return;
    setPlacing(true);
    setError("");
    try {
      key.current ??= sessionStorage.getItem(storageKey) || crypto.randomUUID();
      sessionStorage.setItem(storageKey, key.current);
      const { data } = await api.post(
        "/orders/checkout",
        {
          shippingAddress: address,
          saveAddress: e.currentTarget.elements.namedItem("remember")?.checked,
          version: cart.__v,
          quotedTotal: total,
          method: method || cart.methods?.[0],
        },
        {
          headers: { "Idempotency-Key": key.current },
        },
      );
      sessionStorage.removeItem(storageKey);
      await refreshCart();
      navigate(`/orders/${data.order.orderNumber}`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not place order");
    } finally {
      setPlacing(false);
    }
  };

  if (loading) return <Skeleton />;
  if (failed)
    return (
      <button className="btn-primary m-10" onClick={refreshCart}>
        Cart unavailable · Retry
      </button>
    );
  if (items.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <div className="progress-rule" aria-hidden="true" />
      <h1 className="font-display text-3xl font-semibold text-navy">Checkout</h1>

      <div className="mt-6 rounded-lg border border-navy/10 bg-white p-4">
        {items.map((item) => (
          <div key={item._id} className="flex justify-between py-1.5 text-sm">
            <span className="text-navy/80">
              {item.product?.name} ({item.size} {item.colour}) × {item.quantity}
            </span>
            <span className="font-medium text-navy">₹{item.priceAtAdd * item.quantity}</span>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-navy/10 pt-2 font-semibold text-navy">
          <span>Total</span>
          <span>₹{total}</span>
        </div>
      </div>

      <form onSubmit={placeOrder} className="mt-6 space-y-4 rounded-lg border border-navy/10 bg-white p-5">
        <h2 className="font-display text-lg font-semibold text-navy">Shipping address</h2>
        {user.addresses?.length > 0 && (
          <label>
            Address book
            <select
              className="input-field"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value !== "") setAddress(user.addresses[Number(e.target.value)]);
              }}
            >
              <option value="">Choose saved address</option>
              {user.addresses.map((a, i) => (
                <option value={i} key={i}>
                  {a.line1}, {a.city} {a.pincode}
                </option>
              ))}
            </select>
          </label>
        )}
        {!user.guest && (
          <label className="block">
            <input type="checkbox" name="remember" /> Save this address with my order
          </label>
        )}
        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {Object.entries({
          line1: "Address line",
          city: "City",
          state: "State",
          pincode: "Pincode",
          phone: "Mobile number",
        }).map(([k, label]) => (
          <label className="field block" key={k}>
            <input
              required
              className="input-field"
              placeholder=" "
              autoComplete={
                {
                  line1: "address-line1",
                  city: "address-level2",
                  state: "address-level1",
                  pincode: "postal-code",
                  phone: "tel",
                }[k]
              }
              type={k === "phone" ? "tel" : "text"}
              pattern={
                k === "pincode" ? "[1-9][0-9]{5}" : k === "phone" ? "([+]91)?[6-9][0-9]{9}" : undefined
              }
              value={address[k]}
              onChange={(e) => setAddress({ ...address, [k]: e.target.value })}
            />
            <span>{label}</span>
          </label>
        ))}
        {cart.discount > 0 && <p>Discount ₹{cart.discount}</p>}
        <label>
          Payment method
          <select
            className="input-field"
            value={method || cart.methods?.[0]}
            onChange={(e) => choose(e.target.value)}
          >
            {cart.methods?.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <Hold total={total} disabled={placing || pending} />
        <button type="submit" disabled hidden aria-hidden="true" />
        <button type="submit" hidden data-confirmed disabled={placing} aria-hidden="true" tabIndex={-1} />
      </form>
    </div>
  );
}
