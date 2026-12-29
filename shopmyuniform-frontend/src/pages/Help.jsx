import { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { savedKey, saved } from "../components/Heart";
import { useAuth } from "../context/AuthContext";
import ProductCard from "../components/ProductCard";
import api from "../api/axios";
export function Saved() {
  const { user } = useAuth(),
    [rows, set] = useState(null);
  useEffect(() => {
    let version = 0;
    const load = async () => {
      const n = ++version,
        ids = saved(savedKey(user)),
        chunks = [];
      for (let i = 0; i < ids.length; i += 50)
        chunks.push(api.get("/products/batch", { params: { ids: ids.slice(i, i + 50).join(",") } }));
      try {
        const rows = (await Promise.all(chunks)).flatMap((r) => r.data.products);
        const byId = new Map(rows.map((p) => [p._id, p]));
        if (version === n) set(ids.map((id) => byId.get(id)));
      } catch {
        if (version === n) set(ids.map(() => null));
      }
    };
    load();
    window.addEventListener("saved", load);
    return () => window.removeEventListener("saved", load);
  }, [user]);
  return (
    <section className="store-width py-16">
      <h1 className="font-display text-4xl mb-8">Saved on this device</h1>
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        {!rows
          ? "Loading…"
          : rows.length
            ? rows.map((p, i) => (p ? <ProductCard key={p._id} product={p} /> : <p key={i}>Unavailable</p>))
            : "Select a heart to save an item."}
      </div>
    </section>
  );
}

const topics = {
  sizes: [
    "Size guide",
    "school-morning",
    "Measure over a light layer. Keep the tape level and leave room to move.",
    [
      [
        "Shirts and blazers",
        "Measure around the fullest part of the chest, just under the arms. For shoulder width, measure across the back from one shoulder seam to the other.",
      ],
      [
        "Trousers and skirts",
        "Measure the waist where the waistband sits. For the inseam, use a pair that fits well and measure from the crotch seam to the hem. Measure skirt length from waistband to hem.",
      ],
      [
        "Compare with the item",
        "Open the product’s size guide to compare in centimetres or inches. Check the school’s length rules before ordering.",
      ],
    ],
  ],
  shipping: [
    "Shipping",
    "campuses/meridian",
    "Check the delivery address and phone number before placing your order.",
    [
      [
        "Before checkout",
        "Use the recipient’s full name, door number, street, locality and six-digit PIN code. Check delivery availability and charges with support if the checkout does not show them.",
      ],
      [
        "After checkout",
        "Open My orders and choose an order to see its status. When a tracking link is available it will appear there. A shipping date and a delivery date can differ.",
      ],
    ],
  ],
  returns: [
    "Returns & exchanges",
    "wardrobe",
    "Have your order number, item and original size ready.",
    [
      [
        "Start a request",
        "In My orders, open a delivered order. Select the item and quantity. For an exchange, choose the replacement size. Leave it blank for a return.",
      ],
      [
        "After submitting",
        "Check the order status for updates. Keep the item and packaging together until you receive instructions. Approval and replacement stock need to be confirmed.",
      ],
    ],
  ],
  faq: [
    "Frequently asked questions",
    "academy",
    "Quick answers for school mornings and everything that comes before them.",
    [
      [
        "How can I find my campus?",
        "Search the directory by school or neighbourhood. Check the address, then choose Browse school collection if it is available.",
      ],
      [
        "Why can’t I shop every school?",
        "Some campuses have directory information only. A school listing does not mean a uniform has been approved by that school.",
      ],
      [
        "Can I change a size?",
        "Select an available size in your cart before checkout. For a delivered order, open the item in My orders to request an exchange.",
      ],
      [
        "Where is my order?",
        "Sign in with the account used at checkout, then open My orders. Tracking appears once a link has been added.",
      ],
      ["Can I order books?", "Textbooks and notebooks are listed as upcoming. They cannot be ordered yet."],
    ],
  ],
  about: [
    "About ShopMyUniform",
    "school-morning",
    "A schoolwear store built around the way families shop.",
    [
      [
        "Start with a school",
        "Search by neighbourhood to distinguish campuses with similar names. Where a published uniform guide is available, compare its requirements with the store’s selection.",
      ],
      [
        "Build a kit",
        "From everyday shirts to sportswear, check each item’s size and availability. Save favourites while you compare, or go straight to the cart.",
      ],
    ],
  ],
  contact: [
    "Contact & support",
    "campuses/rockwell",
    "Use the signed-in support chat for help with a product or order.",
    [
      [
        "For product questions",
        "Include the school, campus, class and item name. Mention the size you are comparing.",
      ],
      [
        "For order questions",
        "Have your order number ready. Never share passwords, one-time codes, card numbers or UPI PINs in chat.",
      ],
    ],
  ],
  bulk: [
    "School & bulk orders",
    "wardrobe",
    "Prepare a size breakdown before asking about a group order.",
    [
      [
        "Make a list",
        "Group quantities by campus, class, garment and size. Add house colours, accessories and any crest requirements. Use counts instead of student names.",
      ],
      [
        "Check availability",
        "Ask support about the items, quantities, delivery area and required date before paying. A chat message does not reserve stock or confirm a group price.",
      ],
    ],
  ],
  privacy: [
    "Privacy",
    "campuses/sancta",
    "How information is used in the store.",
    [
      [
        "Account and delivery",
        "Your profile, school selection and delivery information help match products to a campus and fulfil orders. The store uses a session cookie to keep you signed in.",
      ],
      [
        "On this device",
        "Saved items and theme preferences use browser storage. Clearing site data can remove these preferences. Sign out on shared devices.",
      ],
      [
        "Support conversations",
        "Chat history is saved to your account. The AI assistant may send your question and relevant context to Google Gemini. Avoid sharing payment details or sensitive information about a child.",
      ],
    ],
  ],
  terms: [
    "Terms of use",
    "campuses/hps",
    "Shopping information for parents and school representatives.",
    [
      [
        "Choosing a uniform",
        "Check campus, class, house and size before submitting an order. Illustrations are for reference. A school name or photograph does not imply endorsement.",
      ],
      [
        "Pricing and stock",
        "The store checks prices and availability at checkout. Review the total before confirming. Contact support if an order appears incorrect.",
      ],
      [
        "Account safety",
        "Keep login details private. Use only an account and payment method you are authorised to use.",
      ],
    ],
  ],
  refund: [
    "Refunds",
    "essentials",
    "Follow your order from a return request to a payment query.",
    [
      [
        "Check the request",
        "A return request does not confirm a refund. Open My orders to see the current status. Ask support to confirm eligibility before sending an item back.",
      ],
      [
        "Payment questions",
        "Keep your order number and payment reference. Confirm the amount, method and expected timing with support. Never share a PIN or verification code to receive money.",
      ],
    ],
  ],
};
export function Help() {
  const { topic } = useParams();
  const key = Object.hasOwn(topics, topic) ? topic : "faq";
  const [title, picture, lead, sections] = topics[key];
  const { user } = useAuth();
  const support = ["bulk", "contact"].includes(key);
  const track = ["shipping", "refund", "returns"].includes(key);
  return (
    <article className="help-story store-width">
      <header className="help-cover">
        <div>
          <Link to="/">ShopMyUniform</Link>
          <h1>{title}</h1>
          <p>{lead}</p>
        </div>
        <img src={"/" + picture + ".webp"} alt="" width="680" height="440" />
      </header>
      <div className="help-body">
        <section>
          {sections.map(([label, body]) =>
            key === "faq" ? (
              <details key={label}>
                <summary>{label}</summary>
                <p>{body}</p>
              </details>
            ) : (
              <section key={label}>
                <h2>{label}</h2>
                <p>{body}</p>
              </section>
            ),
          )}
          {["terms", "privacy", "refund", "shipping", "returns"].includes(key) && (
            <p className="help-note">
              Customer guidance only. The full policy has not been published. Please confirm any specific
              conditions with support before ordering.
            </p>
          )}
          {support && user && !user.guest ? (
            <button
              className="btn-primary"
              onClick={() => document.querySelector("[data-chat-widget]")?.click()}
            >
              Toggle support chat
            </button>
          ) : (
            <Link
              className="btn-primary"
              to={support ? "/login" : track ? "/orders" : key === "sizes" ? "/#products" : "/#schools"}
            >
              {support
                ? "Sign in for support"
                : track
                  ? "Track orders"
                  : key === "sizes"
                    ? "Find an item"
                    : "Find your school"}
            </Link>
          )}
        </section>
        <aside>
          <h2>More help</h2>
          {["sizes", "shipping", "returns", "refund", "faq", "contact"]
            .filter((k) => k !== key)
            .map((k) => (
              <Link key={k} to={"/help/" + k}>
                {topics[k][0]} <span aria-hidden="true">↗</span>
              </Link>
            ))}
        </aside>
      </div>
    </article>
  );
}
