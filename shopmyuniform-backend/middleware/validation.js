import { z } from "zod";

export const id = z.string().regex(/^[0-9a-f]{24}$/i);
const field = z.string().trim().max(200);
const required = field.min(1);
const role = z.enum(["parent", "student"]);
const pin = z
  .string()
  .trim()
  .regex(/^[1-9][0-9]{5}$/, "Enter a valid six-digit PIN");
const phone = z
  .string()
  .trim()
  .regex(/^(?:[+]91)?[6-9][0-9]{9}$/, "Enter a ten-digit mobile number");
const address = z.strictObject({ line1: field, city: field, state: field, pincode: pin.or(z.literal("")) });
export const shipping = z.object({
  saveAddress: z.boolean().optional(),
  method: field.optional(),
  version: z.int().optional(),
  quotedTotal: z.number().optional(),
  shippingAddress: z.strictObject({
    line1: required,
    city: required,
    state: required,
    pincode: pin.refine(
      (v) =>
        !process.env.SERVICE_PINCODES ||
        process.env.SERVICE_PINCODES.split(",")
          .map((s) => s.trim())
          .includes(v),
      "Delivery unavailable at this PIN",
    ),
    phone,
  }),
});
export const profile = z
  .strictObject({
    name: required,
    school: id.or(z.literal("")).nullable(),
    phone: phone.or(z.literal("")),
    role,
    address: address.partial(),
    studentDetails: z.strictObject({ studentName: field, grade: field, section: field }).partial(),
  })
  .partial();
export const credentials = z.strictObject({
  email: z.email().max(254),
  password: z.string().min(1).max(256),
});
export const registration = credentials.extend({ name: required, role: role.optional() });
export const school = z.strictObject({
  name: required,
  address: field.optional(),
  classes: z.array(required).max(100).optional(),
  logo: z.url().optional(),
});
export const product = z.strictObject({
  name: required,
  description: z.string().max(4000).optional(),
  school: id,
  category: required,
  gender: field.optional(),
  price: z.number().nonnegative().max(10000000).multipleOf(0.01),
  images: z
    .array(z.union([z.url({ protocol: /^https$/ }), z.string().regex(/^\/media\/[a-f0-9]{24}$/)]))
    .max(12)
    .optional(),
  sizes: z
    .array(
      z.strictObject({
        label: required,
        stock: z.int().nonnegative(),
        waistCm: z.number().positive().optional(),
        lengthCm: z.number().positive().optional(),
        shoulderCm: z.number().positive().optional(),
        inseamCm: z.number().positive().optional(),
        chestIn: z.number().positive().optional(),
        heightCm: z.number().positive().optional(),
      }),
    )
    .min(1)
    .max(100)
    .refine((rows) => new Set(rows.map((r) => r.label)).size === rows.length),
  colour: field.optional(),
  fabric: field.optional(),
  fit: field.optional(),
  care: field.optional(),
  durability: field.optional(),
  sizeGuideNotes: field.optional(),
  isActive: z.boolean().optional(),
});
export const body = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: result.error.issues[0].message });
  req.body = result.data;
  next();
};
