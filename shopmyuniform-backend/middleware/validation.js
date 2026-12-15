import { z } from "zod";

export const id = z.string().regex(/^[0-9a-f]{24}$/i);
const field = z.string().trim().max(200);
const required = field.min(1);
const role = z.enum(["parent", "student"]);
const address = z.strictObject({ line1: field, city: field, state: field, pincode: field });
export const shipping = z.object({
  shippingAddress: z.strictObject({ line1: required, city: required, state: required, pincode: required }),
});
export const profile = z
  .strictObject({
    name: required,
    school: id.or(z.literal("")).nullable(),
    phone: field,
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
    .array(z.url({ protocol: /^https$/ }))
    .max(12)
    .optional(),
  sizes: z
    .array(
      z.strictObject({
        label: required,
        stock: z.int().nonnegative(),
        chestIn: z.number().positive().optional(),
        heightCm: z.number().positive().optional(),
      }),
    )
    .max(100)
    .refine((rows) => new Set(rows.map((r) => r.label)).size === rows.length),
  sizeGuideNotes: field.optional(),
  isActive: z.boolean().optional(),
});
export const body = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) return res.status(400).json({ message: "Check the submitted fields" });
  req.body = result.data;
  next();
};
