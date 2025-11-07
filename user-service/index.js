import express from "express";
import { Pool } from "pg";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import bycrypt from "bcrypt";
import Redis from "ioredis";

import { authMiddleware } from "./middleware/authMiddleware.js";
import { rateLimiter } from "./middleware/rateLimiter.js";

dotenv.config();

const app = express();
app.use(express.json());

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
});

pool.connect()
    .then(() => console.log("Connected to the database"))
    .catch((err) => console.error("Database connection error:", err));

const redis = new Redis({ host: process.env.REDIS_HOST, port: process.env.REDIS_PORT });

redis.on("connect", () => {
    console.log("Connect Redis");
});
redis.on("error", (err) => {
    console.log("Redis error", err);
});

app.post("/register", async (req, res) => {
    const { name, password, email } = req.body;

    try {
        let result = await pool.query(`SELECT * FROM users WHERE name = $1 OR email = $2 LIMIT 1`, [
            name,
            email,
        ]);
        if (result.rows.length > 0) {
            let existingUser = result.rows[0];
            if (existingUser.name == name) {
                return res.status(400).json({ message: "Username already taken" });
            }

            if (existingUser.email == email) {
                return res.status(400).json({ message: "Email already registered" });
            }
        }

        const hashedPassword = await bycrypt.hash(password, 10);

        await pool.query(`INSERT INTO users (name, password, email) VALUES ($1, $2, $3)`, [
            name,
            hashedPassword,
            email,
        ]);

        res.json({ message: "User registered successfully" });
    } catch (error) {
        console.error("Error registering user:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.post("/login", rateLimiter(redis), async (req, res) => {
    const { email, password } = req.body;

    try {
        let result = await pool.query(`SELECT * FROM users WHERE email = $1 LIMIT 1`, [email]);
        let user = result.rows[0];

        if (!user) {
            return res.status(400).json({ message: "User not found" });
        }

        let isMatch = await bycrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid password" });
        }

        const token = jwt.sign({ id: user.id, email }, process.env.JWT_SECRET, { expiresIn: "1h" });

        res.json({ message: "Login successful", token });
    } catch (error) {
        console.error("Error login user:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.get("/profile", authMiddleware, async (req, res) => {
    try {
        let result = await pool.query(`SELECT * FROM users WHERE id = $1`, [req.user.id]);
        let user = result.rows[0];
        res.json(user);
    } catch (err) {
        console.error("Error profile:", err);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.get("/user/:id", async (req, res) => {
    const userId = req.params.id;

    try {
        const result = await pool.query("SELECT * FROM users WHERE id = $1", [userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error("Error user:", err);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.listen(process.env.PORT, () => {
    console.log(`User Service running on port ${process.env.PORT}`);
});
