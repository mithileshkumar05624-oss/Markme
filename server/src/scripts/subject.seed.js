import mongoose from "mongoose";
import Subject from "../modules/subject/subject.model.js";
import connectToMongoDB from "../config/db.js";

const subjects = [
  { name: "Big Data", code: "BCS-061" },
  { name: "Software Engineering", code: "BCS-601" },
  { name: "Compiler Design", code: "BCS-602" },
  { name: "Computer Networks", code: "BCS-603" },
  { name: "Software Engineering Lab", code: "BCS-651" },
  { name: "Compiler Design Lab", code: "BCS-652" },
  { name: "Computer Networks Lab", code: "BCS-653" },
  { name: "Software Project Management", code: "BOE-068" },
];

const seedSubjects = async () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seeding is disabled in production");
  }

  try {
    await connectToMongoDB();

    const operations = subjects.map((subject) => ({
      updateOne: {
        filter: { code: subject.code }, // one subject per code
        update: { $setOnInsert: subject }, // only insert if not exists, do not update existing record. without this existing record will be overwritten with same data, which is not a problem but unnecessary write operation
        upsert: true, // insert if not exists, update if exists. without this duplicate key error on rerun
      },
    }));

    const result = await Subject.bulkWrite(operations); // bulkWrite does batch operation

    console.log("Seeding completed");
    console.log("Upserted:", result.upsertedCount);
    console.log("Modified:", result.modifiedCount);
  } catch (error) {
    console.error("Seeding failed:", error);
  } finally {
    await mongoose.connection.close();
  }
};

seedSubjects();
