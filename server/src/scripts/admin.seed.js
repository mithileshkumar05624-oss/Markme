// admin.seed.js
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import User from "../modules/user/user.model.js";
import connectToMongoDB from "../config/db.js";
import { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } from "../config/env.js";

const seedAdmin = async () => {
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error("Admin credentials are not set in environment variables");
    process.exit(1);
  }

  try {
    await connectToMongoDB();

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const result = await User.updateOne(
      { email: ADMIN_EMAIL },
      {
        $setOnInsert: {
          name: ADMIN_NAME,
          email: ADMIN_EMAIL,
          password: hashedPassword,
          role: "admin",
        },
      },
      { upsert: true },
    );

    if (result.upsertedCount > 0) {
      console.log("Admin created successfully");
    } else {
      console.log("Admin already exists");
    }
  } catch (error) {
    console.error("Admin seeding failed:", error);
  } finally {
    await mongoose.connection.close();
    process.exit();
  }
};

seedAdmin();
