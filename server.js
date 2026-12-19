import "dotenv/config";

import express from "express";
import cors from "cors";

import users from "./routes/users.js";
import auth from "./routes/auth.js";
import coursework from "./routes/coursework.js";

import errorHandler from "./middleware/errorHandler.js";
import requireAuth from "./middleware/auth.js";

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Configure express
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/", (req, res) => {
    res.status(200).json({
        message: "StudyDeck API is running!"
    });
});

// Register the routes
app.use("/users", users);
app.use("/auth", auth);
app.use("/coursework", requireAuth, coursework);

// Unknown routes get a JSON 404 instead of Express's HTML page
app.use((req, res) => {
    res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
});

app.use(errorHandler);

// 0.0.0.0 so a phone on the same Wi-Fi can reach the API
app.listen(PORT, "0.0.0.0", () => {
    console.log("Server is running on port", PORT);
});
