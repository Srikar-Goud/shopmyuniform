import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      throw new Error("MONGO_URI is not set in the environment");
    }
    const conn = await mongoose.connect(uri, {
      monitorCommands: true,
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: Number(process.env.MONGO_POOL_SIZE || 100),
    });
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (err) {
    console.error("MongoDB connection failed", err.name);
    process.exit(1);
  }
};

export default connectDB;
