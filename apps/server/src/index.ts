import Fastify from "fastify";
import cors from "@fastify/cors";
import { Server } from "socket.io";

const app = Fastify({
  logger: true,
});

await app.register(cors, {
  origin: "http://localhost:5173",
});

app.get("/api/health", async () => {
  return {
    success: true,
    message: "Reelunion server is running!",
  };
});

const httpServer = await app.listen({
  port: 3000,
  host: "0.0.0.0",
});

const io = new Server(app.server, {
  cors: {
    origin: "http://localhost:5173",
  },
});

io.on("connection", (socket) => {
  app.log.info(`Client connected: ${socket.id}`);

  socket.on("disconnect", () => {
    app.log.info(`Client disconnected: ${socket.id}`);
  });
});

app.log.info(`Server started at ${httpServer}`);