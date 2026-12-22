import express from "express";
import { createServer } from "node:http";
import { attachMultiplayer } from "./multiplayer.js";
import helmet from "helmet";
import cors from "cors";
import { config } from "./config.js";
import { checkDatabase, db } from "./db/pool.js";
import authRouter from "./routes/auth.js";
import playerDataRouter from "./routes/player-data.js";
import adminConfigRouter from "./routes/admin-config.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
const allowedOrigins = new Set([config.CORS_ORIGIN]);
if (config.NODE_ENV !== "production") {
  try {
    const configuredOrigin = new URL(config.CORS_ORIGIN);
    if (configuredOrigin.hostname === "localhost" || configuredOrigin.hostname === "127.0.0.1") {
      const alias = configuredOrigin.hostname === "localhost" ? "127.0.0.1" : "localhost";
      configuredOrigin.hostname = alias;
      allowedOrigins.add(configuredOrigin.origin);
    }
  } catch {
    // CORS_ORIGIN is validated by the environment schema.
  }
}
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "32kb" }));

app.get("/healthz", (_request, response) => {
  response.json({
    ok: true,
    service: "driftbound-server",
    environment: config.NODE_ENV
  });
});

app.get("/readyz", async (_request, response) => {
  try {
    await checkDatabase();
    response.json({ ok: true, database: "connected" });
  } catch (error) {
    console.error("Database readiness check failed:", error);
    response.status(503).json({ ok: false, database: "unavailable" });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/player", playerDataRouter);
app.use("/api/admin", adminConfigRouter);
app.use("/api", adminConfigRouter);

const server = createServer(app);
attachMultiplayer(server);
server.listen(config.PORT, config.HOST, () => {
  console.log(`Driftbound server listening on http://${config.HOST}:${config.PORT}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}; shutting down...`);
  server.close(async () => {
    await db.end();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
