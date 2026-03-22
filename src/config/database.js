import mongoose from "mongoose";

async function connectDB() {
  try {
    const status = await mongoose.connect(process.env.MONGODB_URL);

    console.log(`MongoDB connected: ${status.connection.host}`);
  } catch (error) {
    console.log(`DB Error: ${error.message}`);
    // Don't exit the process here so the dev server can start even when MongoDB
    // isn't running locally. This makes local frontend development easier —
    // production should still fail fast, but for local dev we tolerate a
    // missing database and let routes handle the absence gracefully.
    return null;
  }
}

export default connectDB;
