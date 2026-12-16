import Coupon from "../models/Coupon.js";
import { methods } from "./payments.js";
export async function quote(subtotal, code, session) {
  const coupon =
    code &&
    (await Coupon.findOne({ code, active: true })
      .session(session || null)
      .lean());
  const discount = coupon ? Math.round((subtotal * coupon.percent) / 100) : 0;
  return { coupon: coupon?.code, discount: discount / 100, total: (subtotal - discount) / 100 };
}
export async function present(cart, res) {
  await cart.populate("items.product", "name images price sizes school colour category");
  const amount = cart.items.reduce((sum, i) => sum + Math.round(i.priceAtAdd * 100) * i.quantity, 0);
  res.json({ cart: { ...cart.toObject(), ...(await quote(amount, cart.coupon)), methods: methods() } });
}
