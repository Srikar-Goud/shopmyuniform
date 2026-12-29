import { Skeleton } from "../components/Placeholder";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

const STATUS_STYLES = {
  Placed: "bg-blue-100 text-blue-800",
  Processing: "bg-amber-100 text-amber-800",
  Shipped: "bg-indigo-100 text-indigo-800",
  Delivered: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-700",
  "Return Requested": "bg-orange-100 text-orange-800",
  Returned: "bg-gray-200 text-gray-700",
};

export default function Orders() {
  const [error, fail] = useState(false);
  const [orders, setOrders] = useState(null);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(false);
  const load = async (after) => {
    fail(false);
    setLoading(true);
    try {
      const { data } = await api.get("/orders/my-orders", { params: { cursor: after } });
      setOrders((prev) => (after ? [...prev, ...data.orders] : data.orders));
      setCursor(data.nextCursor);
    } catch {
      fail(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="font-display text-3xl font-semibold text-navy">My orders</h1>
      <p className="my-4">
        Open an order for its status and available tracking link.{" "}
        <Link className="underline" to="/help/shipping">
          Shipping help
        </Link>
      </p>

      {error ? (
        <button onClick={() => load()}>Unable to load orders · Retry</button>
      ) : orders === null ? (
        <Skeleton />
      ) : orders.length === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed border-navy/20 py-16 text-center">
          <p className="text-navy/60">No orders yet.</p>
          <Link to="/" className="btn-primary mt-4 inline-flex">
            Start shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 divide-y divide-navy/10 rounded-lg border border-navy/10 bg-white">
          {orders.map((o) => (
            <Link
              key={o._id}
              to={`/orders/${o.orderNumber}`}
              className="flex items-center justify-between p-4 hover:bg-navy/5"
            >
              <div>
                <p className="font-semibold text-navy">{o.orderNumber}</p>
                <p className="text-xs text-navy/50">Placed {new Date(o.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="text-right">
                <p className="font-medium text-navy">₹{o.total}</p>
                <span className={`badge mt-1 ${STATUS_STYLES[o.status] || "bg-gray-100 text-gray-700"}`}>
                  {o.status}
                </span>
              </div>
            </Link>
          ))}
          {cursor && (
            <button disabled={loading} className="btn-secondary" onClick={() => load(cursor)}>
              More orders
            </button>
          )}
        </div>
      )}
    </div>
  );
}
