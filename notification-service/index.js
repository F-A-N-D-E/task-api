import amqp from "amqplib";
import dotenv from "dotenv";
import { WebSocketServer } from "ws";

dotenv.config();

const wss = new WebSocketServer({ port: process.env.PORT });
console.log(`WebSocket server running on ws://localhost:${process.env.PORT}`);

wss.on("connection", (ws) => {
    console.log("Client connected");

    ws.on("close", () => {
        console.log("Client disconnected");
    });
});

(async () => {
    try {
        console.log("Connecting to RabbitMQ...");
        const c = await amqp.connect(process.env.RABBITMQ_URL);
        const channel = await c.createChannel();

        await channel.assertQueue(process.env.QUEUE_NAME);
        console.log(`Connected. Listening queue "${process.env.QUEUE_NAME}"...`);

        channel.consume(process.env.QUEUE_NAME, (msg) => {
            const task = JSON.parse(msg.content.toString());

            wss.clients.forEach((client) => {
                if (client.readyState === 1) {
                    client.send(JSON.stringify(task));
                }
            });

            console.log("task:", task);
            channel.ack(msg);
        });
    } catch (error) {
        console.error("Notification Service error:", err);
        process.exit(1);
    }
})();
