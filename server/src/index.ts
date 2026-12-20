import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { checkDatabase, db } from "./db/pool.js";

const app = express();

app.disable("x-powered-by");
app.use(helmet());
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
  } catch {
    response.status(503).json({ ok: false, database: "unavailable" });
  }
});

const server = app.listen(config.PORT, config.HOST, () => {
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
