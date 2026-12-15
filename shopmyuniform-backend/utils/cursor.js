import mongoose from "mongoose";

export function after(cursor) {
  if (!cursor) return {};
  const [date, id, extra] = typeof cursor === "string" ? cursor.split("_") : [];
  const createdAt = new Date(date);
  if (extra !== undefined || !Number.isFinite(createdAt.getTime()) || !mongoose.isObjectIdOrHexString(id)) {
    throw Object.assign(new Error("Invalid cursor"), { status: 400, expose: true });
  }
  return { $or: [{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lt: id } }] };
}
export const cursorFor = (row) => row.createdAt.toISOString() + "_" + row._id;
