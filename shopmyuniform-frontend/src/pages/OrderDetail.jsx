import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import api from "../api/axios";

export default function OrderDetail() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [order, setOrder] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const load = () =>
    api
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.order))
      .catch(() => setMessage("Order unavailable. Check your connection and order number."));

  useEffect(() => {
    load();
  }, [id]);

  if (!order) return <p className="py-16 text-center text-navy/50">{message || "Loading..."}</p>;

  const canReturn =
    order.status === "Delivered" && Date.now() - Date.parse(order.deliveredAt) <= 15 * 86400000;

  const submitReturn = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage("");
    try {
      const fields = new FormData(e.currentTarget);
      await api.post(`/orders/${order._id}/return`, {
        reason,
        line: Number(fields.get("line")),
        quantity: Number(fields.get("quantity")),
        size: fields.get("size").trim(),
      });
      setMessage("Return/exchange request submitted.");
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not submit request");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-10">
      <div className="flex items-center justify-between">
        <span aria-hidden className="checkmark" />{" "}
        <h1 className="break-all font-display text-2xl font-semibold text-navy">Order {order.orderNumber}</h1>
        <span className="badge bg-navy/10 text-navy">{order.status}</span>
      </div>
      <p className="mt-1 text-sm text-navy/50">Placed on {new Date(order.createdAt).toLocaleString()}</p>

      <div className="mt-6 rounded-lg border border-navy/10 bg-white p-4">
        {order.items.map((item, i) => (
          <div key={i} className="flex justify-between py-1.5 text-sm">
            <span className="text-navy/80">
              {item.name} ({item.size} {item.colour}) × {item.quantity}
            </span>
            <span className="font-medium text-navy">₹{item.price * item.quantity}</span>
            <button
              className="underline print:hidden"
              onClick={() =>
                addToCart(item.product, item.size, item.quantity)
                  .then(() => setMessage("Added to cart"))
                  .catch(() => setMessage("Item unavailable"))
              }
            >
              Reorder
            </button>
          </div>
        ))}
        <div className="mt-2 flex justify-between border-t border-navy/10 pt-2 font-semibold text-navy">
          <span>Total</span>
          <span>₹{order.total}</span>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-navy/10 bg-white p-4">
        <h2 className="font-display text-base font-semibold text-navy">Status history</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {order.statusHistory.map((s, i) => (
            <li
              key={i}
              style={{ animationDelay: i * 60 + "ms" }}
              className="timeline flex justify-between text-navy/70"
            >
              <span>{s.status}</span>
              <span className="text-navy/40">{new Date(s.at).toLocaleString()}</span>
            </li>
          ))}
        </ul>
        {order.expectedDeliveryDate && (
          <p className="mt-3 text-sm text-navy/60">
            Expected delivery: {new Date(order.expectedDeliveryDate).toLocaleDateString()}
          </p>
        )}
      </div>

      <p role="status" className="my-4">
        {message}
      </p>
      <p>
        {order.method} · {order.payment} {order.discount > 0 && " · Discount ₹" + order.discount}
      </p>
      <p>{Object.values(order.shippingAddress || {}).join(", ")}</p>
      <div className="flex flex-wrap gap-5 my-6 print:hidden">
        {order.tracking && (
          <a href={order.tracking} target="_blank" rel="noreferrer">
            Track parcel
          </a>
        )}
        <button className="underline" onClick={() => window.print()}>
          Print / Save order PDF
        </button>
        {order.payment === "Pending" && order.status === "Placed" && (
          <button
            className="btn-primary"
            onClick={async () => {
              try {
                const { data } = await api.post("/orders/" + order._id + "/payment", {});
                if (!window.Razorpay)
                  await new Promise((resolve, reject) => {
                    const s = document.createElement("script");
                    s.src = "https://checkout.razorpay.com/v1/checkout.js";
                    s.onload = resolve;
                    s.onerror = reject;
                    document.head.appendChild(s);
                  });
                new window.Razorpay({
                  ...data,
                  handler: () => {
                    setMessage("Waiting for payment verification. Refresh to check status.");
                    load();
                  },
                }).open();
              } catch {
                setMessage("Could not start payment. Please retry.");
              }
            }}
          >
            Pay online
          </button>
        )}
        {["Placed", "Processing", "Confirmed", "Packed"].includes(order.status) && (
          <button
            className="underline"
            onClick={async () => {
              if (!confirm("Cancel this order?")) return;
              try {
                await api.post("/orders/" + order._id + "/cancel", {});
                load();
              } catch {
                setMessage("Could not cancel. Check the latest status.");
              }
            }}
          >
            Cancel order
          </button>
        )}
      </div>
      {canReturn && (
        <form onSubmit={submitReturn} className="mt-6 rounded-lg border border-navy/10 bg-white p-4">
          <h2 className="font-display text-base font-semibold text-navy">Return / Exchange</h2>
          <label>
            Item
            <select className="input-field" name="line">
              {order.items.map((i, n) => (
                <option key={n} value={n}>
                  {i.name} {i.size}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantity
            <input className="input-field" required name="quantity" type="number" min="1" defaultValue="1" />
          </label>
          <label>
            Replacement size (leave blank for return)
            <input name="size" className="input-field" />
          </label>
          <textarea
            aria-label="Reason"
            className="input-field mt-3"
            rows={2}
            placeholder="Reason (e.g. size doesn't fit)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <button type="submit" disabled={submitting} className="btn-secondary mt-3">
            {submitting ? "Submitting..." : "Request return / exchange"}
          </button>
          {message && <p className="mt-2 text-sm text-navy/70">{message}</p>}
        </form>
      )}
    </div>
  );
}
