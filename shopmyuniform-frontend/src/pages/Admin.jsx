import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
const statuses = {
  Placed: ["Confirmed", "Cancelled"],
  Confirmed: ["Packed", "Cancelled"],
  Processing: ["Shipped", "Cancelled"],
  Packed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  "Return Requested": ["Returned"],
};
const sections = ["orders", "products", "customers", "coupons", "audit"];
function download(rows) {
  const fields = Object.keys(rows[0]);
  const csv = [fields, ...rows.map((r) => fields.map((k) => r[k]))]
    .map((row) =>
      row
        .map((v) => {
          const s = typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
          return '"' + (/^[\s=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "page.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function ProductForm({ row = {}, save, schools }) {
  const [uploading, upload] = useState(false);
  const [sizes, set] = useState(row.sizes || [{ label: "", stock: 0 }]);
  return (
    <details>
      <summary>
        {row.name || "New product"} · ₹{row.price || 0} {row.isActive === false ? "Archived" : ""}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const fields = Object.fromEntries(new FormData(e.currentTarget));
          const payload = {
            ...fields,
            price: +fields.price,
            isActive: !!fields.isActive,
            sizes,
            images: fields.images.split(/\s+/).filter(Boolean),
          };
          save(() =>
            row._id
              ? api.put("/products/" + row._id, payload, {
                  headers: { "If-Unmodified-Since": row.updatedAt },
                })
              : api.post("/products", payload),
          );
        }}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            "name",
            "price",
            "colour",
            "fabric",
            "care",
            "fit",
            "durability",
            "description",
            "sizeGuideNotes",
          ].map((k) => (
            <label key={k}>
              {k}
              <input
                required={["name", "price"].includes(k)}
                name={k}
                defaultValue={row[k]}
                type={k === "price" ? "number" : "text"}
                step=".01"
              />
            </label>
          ))}
          <label>
            School
            <select name="school" required defaultValue={row.school}>
              {schools.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Category
            <select name="category" defaultValue={row.category}>
              {[
                "Shirt",
                "Trousers",
                "Skirt",
                "Pinafore",
                "Tie",
                "Sweater",
                "Blazer",
                "Shoes",
                "PE Kit",
                "Accessory",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Gender
            <select name="gender" defaultValue={row.gender || "unisex"}>
              <option>boy</option>
              <option>girl</option>
              <option>unisex</option>
            </select>
          </label>
        </div>
        <label>
          Image URLs · one HTTPS link per line
          <input
            type="file"
            accept="image/webp,image/jpeg,image/png"
            multiple
            disabled={uploading}
            aria-label="Upload product photos"
            onChange={async (e) => {
              const input = e.currentTarget,
                area = input.form.elements.namedItem("images");
              const files = Array.from(input.files);
              if (
                files.length + area.value.split(/\s+/).filter(Boolean).length > 12 ||
                files.some((f) => f.size > 4194304)
              ) {
                alert("Limit 12 images, up to 4 MB each");
                return;
              }
              upload(true);
              try {
                for (const file of files) {
                  const { data } = await api.post("/media", file, { headers: { "Content-Type": file.type } });
                  area.value = (area.value + "\n" + data.path).trim();
                }
              } catch {
                alert("Could not upload. Use PNG, JPEG or WebP up to 16 megapixels.");
              } finally {
                upload(false);
                input.value = "";
              }
            }}
          />
          <textarea name="images" defaultValue={row.images?.join("\n")} />
        </label>
        {sizes.map((s, i) => (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 my-4 border-t" key={i}>
            {["label", "stock", "chestIn", "heightCm", "waistCm", "lengthCm", "shoulderCm", "inseamCm"].map(
              (k) => (
                <label key={k}>
                  {k}
                  <input
                    type={k === "label" ? "text" : "number"}
                    required={["label", "stock"].includes(k)}
                    min="0"
                    step={k === "stock" ? 1 : "any"}
                    value={s[k] ?? ""}
                    onChange={(e) =>
                      set(
                        sizes.map((a, n) =>
                          n === i
                            ? {
                                ...s,
                                [k]:
                                  k === "label"
                                    ? e.target.value
                                    : e.target.value === ""
                                      ? undefined
                                      : +e.target.value,
                              }
                            : a,
                        ),
                      )
                    }
                  />
                </label>
              ),
            )}
            <button type="button" onClick={() => set(sizes.filter((_, n) => i !== n))}>
              Remove size
            </button>
          </div>
        ))}
        <button type="button" onClick={() => set([...sizes, { label: "", stock: 0 }])}>
          Add size
        </button>
        <label>
          <input name="isActive" defaultChecked={row.isActive !== false} type="checkbox" /> Active in store
        </label>
        <button disabled={uploading} className="btn-primary">
          Save product
        </button>
      </form>
    </details>
  );
}
function Order({ row, save }) {
  return (
    <details>
      <summary>
        {row.orderNumber} · ₹{row.total} · {row.status} · {row.payment}
      </summary>
      <p>{Object.values(row.shippingAddress || {}).join(", ")}</p>
      {row.items.map((i, n) => (
        <p key={n}>
          {i.name} · {i.colour} {i.size} × {i.quantity} · ₹{i.price}
        </p>
      ))}
      {row.request?.quantity && (
        <p>
          Request · Line {row.request.line + 1} × {row.request.quantity} · {row.request.size || "Return"} ·{" "}
          {row.request.reason}
        </p>
      )}
      {statuses[row.status] && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            save(() => api.patch("/orders/" + row._id + "/status", data));
          }}
        >
          <select name="status" aria-label="New order status">
            {statuses[row.status].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <input type="url" aria-label="Tracking link" placeholder="HTTPS tracking link" name="tracking" />
          <button className="btn-primary">Update status</button>
        </form>
      )}
      <button
        onClick={(e) => {
          const d = e.target.closest("details");
          d.classList.add("printing");
          window.print();
          d.classList.remove("printing");
        }}
      >
        Print packing slip
      </button>
    </details>
  );
}
export default function Admin() {
  const { user } = useAuth();
  const [section, tab] = useState("orders"),
    [page, go] = useState(1),
    [filters, filter] = useState({ q: "", status: "" }),
    [list, set] = useState(),
    [stats, counts] = useState({}),
    [notice, tell] = useState(""),
    [key, reload] = useState(0),
    [schools, schoolList] = useState([]);
  useEffect(() => {
    if (!user?.admin) return;
    let live = true;
    set(null);
    Promise.all([
      api.get("/admin/" + section, { params: { page, ...filters } }),
      api.get("/admin/overview"),
      api.get("/schools"),
    ])
      .then(([l, o, s]) => {
        if (live) {
          set(l.data);
          counts(o.data);
          schoolList(s.data.schools);
        }
      })
      .catch(() => tell("Unable to load records."));
    return () => {
      live = false;
    };
  }, [user, section, page, filters, key]);
  if (!user?.admin) return <p className="p-12">Staff access required.</p>;
  async function save(run) {
    if (!confirm("Save this change?")) return;
    try {
      await run();
      tell("Saved");
      reload((v) => v + 1);
    } catch (e) {
      tell(e.response?.data?.message || "Unable to save. Refresh and retry.");
    }
  }
  return (
    <section className="staff store-width py-12">
      <h1 className="font-display text-4xl mb-6">Store management</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(stats).map(([k, v], i) => (
          <div className="border p-4" key={k}>
            {["Today (UTC)", "Pending", "Low stock", "Paid ₹"][i]}
            <strong className="block text-2xl">{v}</strong>
          </div>
        ))}
      </div>
      <details>
        <summary>Store settings</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const message = e.target.message.value;
            save(() => api.put("/admin/announcement", { message }));
          }}
        >
          <input name="message" placeholder="Announcement" aria-label="Announcement" />
          <button>Publish announcement</button>
        </form>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const name = e.target.school.value;
            save(() => api.post("/schools", { name }));
          }}
        >
          <input name="school" placeholder="School name" aria-label="New school" />
          <button>Add school</button>
        </form>
      </details>
      <nav className="flex gap-3 flex-wrap my-6">
        {sections.map((s) => (
          <button
            className={section === s ? "btn-primary" : "btn-secondary"}
            key={s}
            onClick={() => {
              tab(s);
              go(1);
              filter({ q: "", status: "" });
            }}
          >
            {s}
          </button>
        ))}
      </nav>
      {notice && (
        <button className="toast-fixed" role="status" onClick={() => tell("")}>
          {notice} ×
        </button>
      )}
      <form
        key={section}
        className="grid sm:grid-cols-3 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          filter({ q: e.target.q.value, status: e.target.elements.namedItem("status")?.value || "" });
          go(1);
        }}
      >
        <input name="q" placeholder="Search" aria-label="Search records" />
        {["orders", "products"].includes(section) && (
          <select name="status" aria-label="Filter status">
            <option value="">All</option>
            {(section === "products"
              ? ["low"]
              : [...Object.keys(statuses), "Delivered", "Returned", "Cancelled"]
            ).map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        )}
        <button className="btn-primary">Search</button>
      </form>
      {section === "products" && <ProductForm key={key} schools={schools} save={save} />}
      {section === "coupons" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save(() =>
              api.put("/admin/coupons", {
                code: f.get("code"),
                percent: +f.get("percent"),
                active: f.has("active"),
              }),
            );
          }}
        >
          <input required name="code" aria-label="Code" placeholder="Coupon" />
          <input
            required
            name="percent"
            type="number"
            min="1"
            max="99"
            placeholder="Percent"
            aria-label="Percent"
          />
          <label>
            <input type="checkbox" name="active" /> Active
          </label>
          <button>Save coupon</button>
        </form>
      )}
      {!list ? (
        <div className="skeleton h-20" />
      ) : list.rows.length === 0 ? (
        <p>No records</p>
      ) : (
        list.rows.map((row) =>
          section === "products" ? (
            <ProductForm key={row._id} row={row} save={save} schools={schools} />
          ) : section === "orders" ? (
            <Order row={row} key={row._id} save={save} />
          ) : (
            <div className="border-b py-4 break-words" key={row._id}>
              {Object.entries(row)
                .filter(([k]) => k !== "__v")
                .map(([k, v]) => (
                  <span className="mr-4" key={k}>
                    {k} · {String(v)}
                  </span>
                ))}
            </div>
          ),
        )
      )}
      <div className="flex gap-4 flex-wrap my-4">
        <button disabled={page === 1} onClick={() => go(page - 1)}>
          Previous
        </button>
        <button disabled={!list?.more} onClick={() => go(page + 1)}>
          Next
        </button>
        <button disabled={!list?.rows.length} onClick={() => download(list.rows)}>
          Export page CSV
        </button>
      </div>
    </section>
  );
}
