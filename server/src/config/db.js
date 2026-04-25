//db.js
import mongoose from "mongoose";
import { DB_NAME, MONGO_URL } from "./env.js";

const connectToMongoDB = async () => {
  try {
    const connectionInstance = await mongoose.connect(MONGO_URL, {
      dbName: DB_NAME,
    });
    console.log("Connected to MongoDB:", connectionInstance.connection.host);
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1); // kill nodejs server
  }
};

export default connectToMongoDB;
