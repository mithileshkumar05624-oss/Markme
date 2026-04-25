import mongoose from "mongoose";
import Section from "../modules/section/section.model.js";
import connectToMongoDB from "../config/db.js";

const sections = [
  // Civil Engineering
  { course: "B.tech", branch: "CE", year: 3, name: "CE1" },
  { course: "B.tech", branch: "CE", year: 3, name: "CE2" },

  // Computer Science
  { course: "B.tech", branch: "CS", year: 3, name: "CS1" },
  { course: "B.tech", branch: "CS", year: 3, name: "CS2" },
  { course: "B.tech", branch: "CS", year: 3, name: "CS3" },

  // Electronics
  { course: "B.tech", branch: "EC", year: 3, name: "EC1" },
  { course: "B.tech", branch: "EC", year: 3, name: "EC2" },

  // Electrical
  { course: "B.tech", branch: "EE", year: 3, name: "EE1" },
  { course: "B.tech", branch: "EE", year: 3, name: "EE2" },

  // Environmental
  { course: "B.tech", branch: "EN", year: 3, name: "EN1" },

  // Mechanical
  { course: "B.tech", branch: "ME", year: 3, name: "ME1" },
  { course: "B.tech", branch: "ME", year: 3, name: "ME2" },
  { course: "B.tech", branch: "ME", year: 3, name: "ME3" },
];

const seedSections = async () => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seeding is disabled in production");
  }

  try {
    await connectToMongoDB();

    const operations = sections.map((section) => ({
      updateOne: {
        filter: {
          course: section.course,
          branch: section.branch,
          year: section.year,
          name: section.name,
        },
        update: { $setOnInsert: section },
        upsert: true,
      },
    }));

    const result = await Section.bulkWrite(operations);
    // const result = await Section.bulkWrite(operations, {
    //   ordered: false,
    // });

    console.log("Seeding completed");
    console.log("Upserted:", result.upsertedCount);
    console.log("Modified:", result.modifiedCount);
  } catch (error) {
    console.error("Seeding failed:", error);
  } finally {
    await mongoose.connection.close();
  }
};

seedSections();
