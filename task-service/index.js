import express from "express";
import { Pool } from "pg";
import dotenv from "dotenv";
import axios from "axios";
import amqp from "amqplib";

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

let channel;
const connectRabbitMQ = async () => {
    try {
        const c = await amqp.connect(process.env.RABBITMQ_URL);
        channel = await c.createChannel();
        await channel.assertQueue(process.env.QUEUE_NAME);
        console.log("Connected to RabbitMQ");
    } catch (err) {
        console.error("RabbitMQ connection error:", err);
    }
};
connectRabbitMQ();

app.post("/tasks", async (req, res) => {
    const { title, description, user_id } = req.body;

    try {
        const userResponse = await axios.get(`${process.env.USER_SERVICE_URL}/user/${user_id}`);
        if (!userResponse.data) {
            return res.status(404).json({ message: "User not found" });
        }

        const result = await pool.query(
            `INSERT INTO tasks (title, description, user_id)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [title, description, user_id]
        );

        const task = result.rows[0];

        channel.sendToQueue("task_created", Buffer.from(JSON.stringify(task)));

        res.status(201).json({ message: "Task created successfully", task });
    } catch (err) {
        console.error("Error creating task:", err);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.get("/tasks", async (req, res) => {
    try {
        const result = await pool.query(`SELECT * FROM tasks ORDER BY create_at DESC`);
        res.json(result.rows);
    } catch (err) {
        console.error("Error getting tasks:", err);
        res.status(500).json({ message: "Internal server error" });
    }
});

app.listen(process.env.PORT, () => {
    console.log(`Task Service running on port ${process.env.PORT}`);
});
