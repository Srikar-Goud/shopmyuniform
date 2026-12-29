import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import { app } from "./app.js";
import { watchDatabase } from "./services/metrics.js";

if (!(process.env.JWT_SECRET?.length >= 32))
  throw new Error("Set a strong JWT_SECRET of at least 32 characters");
if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL) throw new Error("CLIENT_URL required");
await connectDB();
watchDatabase(mongoose.connection.getClient());
await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => console.log(`ShopMyUniform API running on port ${PORT}`));
import { closeCache } from "./services/cache.js";
process.once("SIGTERM", () => {
  server.close(async () => {
    closeCache();
    await mongoose.disconnect();
  });
  setTimeout(() => process.exit(1), 25000).unref();
});
