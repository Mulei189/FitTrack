import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "../Models/user.js"; 
import connectDB from "../Config/db.js";

dotenv.config();

const seedAdmin = async () => {
  try {
    await connectDB();

    const email = "karesh@example.com";
    const password = "12345";
    const name = "Dominic Karenge";

    const existingAdmin = await User.findOne({ email });
    if (existingAdmin) {
      console.log("Admin already exists");
      process.exit();
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin"
    });

    console.log("✅ Admin created successfully:", admin);
    process.exit();
  } catch (error) {
    console.error("❌ Error creating admin:", error);
    process.exit(1);
  }
};

seedAdmin();
