import dotenv from "dotenv";
dotenv.config();

import express from "express";
import connectDB from "./database/db.js";
import userRoutes from "./routes/userRoute.js";
import cors from "cors";



// Connect to Database
connectDB();

// Middleware
// Initialize Express app
const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: "http://localhost:5173", // frontend URL
    credentials: true,
  })
);

// Routes
app.use("/api/v1/user", userRoutes);
// Example: http://localhost:8000/api/v1/user/register

// Start server
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => {
  console.log(`Server is listening on PORT ${PORT}`);
});
