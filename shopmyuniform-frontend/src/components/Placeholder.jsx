import { Link } from "react-router-dom";
export function Skeleton({ detail = false }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={"store-width grid gap-5 py-10 " + (detail ? "md:grid-cols-2" : "")}
    >
      {detail && <div className="skeleton aspect-[4/5] rounded-lg" />}
      <div className="grid gap-4 content-start">
        {[0, 1, 2].map((i) => (
          <div key={i} className="skeleton h-24 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
export function EmptyCart() {
  return (
    <div className="text-center mx-auto max-w-md px-6 py-20">
      <h2 className="font-display text-3xl">Your cart is empty</h2>
      <p className="my-5">Find your school to see matching uniforms, or browse the full collection.</p>
      <Link className="btn-primary" to="/#schools">
        Find my school
      </Link>{" "}
      <Link to="/#products" className="block underline mt-5">
        Browse uniforms
      </Link>
    </div>
  );
}
