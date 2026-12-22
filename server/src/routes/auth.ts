import { Router, type Request, type Response } from "express";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import argon2 from "argon2";
import { SignJWT, jwtVerify } from "jose";
import { parse as parseCookie, serialize as serializeCookie } from "cookie";
import { rateLimit } from "express-rate-limit";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { config } from "../config.js";
import { db } from "../db/pool.js";

const router = Router();
const secret = new TextEncoder().encode(config.JWT_SECRET);
const issuer = "driftbound-server";
const audience = "driftbound-client";
const refreshCookieName = "driftbound_refresh";
const refreshCookiePath = "/api/auth";
const refreshTtlMs = config.REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000;
const dummyPasswordHash = argon2.hash("driftbound-invalid-login-sentinel", { type: argon2.argon2id });

interface AccountRow extends RowDataPacket {
  account_id: string;
  email: string;
  username: string;
  password_hash: string;
  status: "active" | "locked" | "pending_verification";
  role: "player" | "admin";
  player_id: string;
  display_name: string;
}

interface SessionRow extends RowDataPacket {
  session_id: string;
  account_id: string;
  expires_at: Date;
  revoked_at: Date | null;
  email: string;
  username: string;
  status: "active" | "locked" | "pending_verification";
  player_id: string;
  display_name: string;
  role: "player" | "admin";
}

const registerSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().trim().email().max(254),
  password: z.string().min(10).max(128)
}).strict();

const loginSchema = z.object({
  identifier: z.string().trim().min(3).max(254),
  password: z.string().min(1).max(128)
}).strict();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "too_many_attempts", message: "Thử lại sau ít phút." }
});

function hashRefreshToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function readRefreshToken(request: Request): string | undefined {
  const raw = request.headers.cookie;
  if (!raw) return undefined;
  return parseCookie(raw)[refreshCookieName];
}

function setRefreshCookie(response: Response, token: string): void {
  response.append("Set-Cookie", serializeCookie(refreshCookieName, token, {
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: "lax",
    path: refreshCookiePath,
    maxAge: Math.floor(refreshTtlMs / 1000)
  }));
}

function clearRefreshCookie(response: Response): void {
  response.append("Set-Cookie", serializeCookie(refreshCookieName, "", {
    httpOnly: true,
    secure: config.NODE_ENV === "production",
    sameSite: "lax",
    path: refreshCookiePath,
    expires: new Date(0),
    maxAge: 0
  }));
}

async function issueAccessToken(accountId: string, sessionId: string): Promise<string> {
  return new SignJWT({ sid: sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(accountId)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

async function createRefreshSession(
  connection: PoolConnection,
  accountId: string
): Promise<{ sessionId: string; token: string }> {
  const sessionId = randomUUID();
  const token = randomBytes(48).toString("base64url");
  const expiresAt = new Date(Date.now() + refreshTtlMs);
  await connection.execute(
    "INSERT INTO refresh_sessions (session_id, account_id, token_hash, expires_at) VALUES (?, ?, ?, ?)",
    [sessionId, accountId, hashRefreshToken(token), expiresAt]
  );
  return { sessionId, token };
}

function publicAccount(row: Pick<AccountRow, "account_id" | "email" | "username" | "player_id" | "display_name" | "role">) {
  return {
    accountId: row.account_id,
    email: row.email,
    username: row.username,
    role: row.role,
    player: { playerId: row.player_id, displayName: row.display_name }
  };
}

function isDuplicateEntry(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error &&
    (error as { code?: string }).code === "ER_DUP_ENTRY";
}

router.post("/register", authLimiter, async (request, response) => {
  const parsed = registerSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "invalid_input", details: parsed.error.flatten().fieldErrors });
    return;
  }

  const username = parsed.data.username;
  const email = parsed.data.email.toLowerCase();
  const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
  const accountId = randomUUID();
  const playerId = randomUUID();
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    await connection.execute(
      "INSERT INTO accounts (account_id, email, username, password_hash) VALUES (?, ?, ?, ?)",
      [accountId, email, username, passwordHash]
    );
    await connection.execute(
      "INSERT INTO players (player_id, account_id, display_name) VALUES (?, ?, ?)",
      [playerId, accountId, username]
    );
    const session = await createRefreshSession(connection, accountId);
    await connection.commit();

    const account: AccountRow = {
      account_id: accountId, email, username, password_hash: passwordHash,
      status: "active", role: "player", player_id: playerId, display_name: username
    } as AccountRow;
    setRefreshCookie(response, session.token);
    response.status(201).json({
      ok: true,
      accessToken: await issueAccessToken(accountId, session.sessionId),
      tokenType: "Bearer",
      expiresIn: 900,
      account: publicAccount(account)
    });
  } catch (error) {
    await connection.rollback();
    if (isDuplicateEntry(error)) {
      response.status(409).json({ error: "account_conflict", message: "Email hoặc username đã được sử dụng." });
      return;
    }
    console.error("Account registration failed:", error);
    response.status(500).json({ error: "internal_error" });
  } finally {
    connection.release();
  }
});

router.post("/login", authLimiter, async (request, response) => {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "invalid_input", details: parsed.error.flatten().fieldErrors });
    return;
  }

  const identifier = parsed.data.identifier.toLowerCase();
  const [rows] = await db.execute<AccountRow[]>(
    `SELECT a.account_id, a.email, a.username, a.password_hash, a.status, a.role,
            p.player_id, p.display_name
       FROM accounts a JOIN players p ON p.account_id = a.account_id
      WHERE a.email = ? OR LOWER(a.username) = ? LIMIT 1`,
    [identifier, identifier]
  );
  const account = rows[0];
  const passwordHashToVerify = account?.password_hash ?? await dummyPasswordHash;
  const validPassword = await argon2.verify(passwordHashToVerify, parsed.data.password).catch(() => false);

  if (!account || !validPassword || account.status !== "active") {
    response.status(401).json({ error: "invalid_credentials", message: "Thông tin đăng nhập không chính xác." });
    return;
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const session = await createRefreshSession(connection, account.account_id);
    await connection.execute("UPDATE accounts SET last_login_at = UTC_TIMESTAMP() WHERE account_id = ?", [account.account_id]);
    await connection.commit();
    setRefreshCookie(response, session.token);
    response.json({
      ok: true,
      accessToken: await issueAccessToken(account.account_id, session.sessionId),
      tokenType: "Bearer",
      expiresIn: 900,
      account: publicAccount(account)
    });
  } catch (error) {
    await connection.rollback();
    console.error("Login session creation failed:", error);
    response.status(500).json({ error: "internal_error" });
  } finally {
    connection.release();
  }
});

router.post("/refresh", async (request, response) => {
  const oldToken = readRefreshToken(request);
  if (!oldToken) {
    response.status(401).json({ error: "invalid_refresh_token" });
    return;
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<SessionRow[]>(
      `SELECT s.session_id, s.account_id, s.expires_at, s.revoked_at,
              a.email, a.username, a.status, a.role, p.player_id, p.display_name
         FROM refresh_sessions s
         JOIN accounts a ON a.account_id = s.account_id
         JOIN players p ON p.account_id = a.account_id
        WHERE s.token_hash = ? LIMIT 1 FOR UPDATE`,
      [hashRefreshToken(oldToken)]
    );
    const session = rows[0];
    if (!session || session.revoked_at || session.expires_at.getTime() <= Date.now() || session.status !== "active") {
      await connection.rollback();
      clearRefreshCookie(response);
      response.status(401).json({ error: "invalid_refresh_token" });
      return;
    }

    const next = await createRefreshSession(connection, session.account_id);
    await connection.execute(
      "UPDATE refresh_sessions SET revoked_at = UTC_TIMESTAMP(), replaced_by_session_id = ? WHERE session_id = ?",
      [next.sessionId, session.session_id]
    );
    await connection.commit();
    setRefreshCookie(response, next.token);
    response.json({
      ok: true,
      accessToken: await issueAccessToken(session.account_id, next.sessionId),
      tokenType: "Bearer",
      expiresIn: 900,
      account: {
        accountId: session.account_id,
        email: session.email,
        username: session.username,
        role: session.role,
        player: { playerId: session.player_id, displayName: session.display_name }
      }
    });
  } catch (error) {
    await connection.rollback();
    console.error("Refresh-token rotation failed:", error);
    response.status(500).json({ error: "internal_error" });
  } finally {
    connection.release();
  }
});

router.post("/logout", async (request, response) => {
  const token = readRefreshToken(request);
  if (token) {
    await db.execute(
      "UPDATE refresh_sessions SET revoked_at = UTC_TIMESTAMP() WHERE token_hash = ? AND revoked_at IS NULL",
      [hashRefreshToken(token)]
    );
  }
  clearRefreshCookie(response);
  response.json({ ok: true });
});

router.get("/me", async (request, response) => {
  const authorization = request.header("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  const accessToken = match?.[1];
  if (!accessToken) {
    response.status(401).json({ error: "missing_access_token" });
    return;
  }

  try {
    const { payload } = await jwtVerify(accessToken, secret, { issuer, audience, algorithms: ["HS256"] });
    if (!payload.sub || typeof payload.sid !== "string") throw new Error("Invalid token claims");
    const [rows] = await db.execute<AccountRow[]>(
      `SELECT a.account_id, a.email, a.username, a.password_hash, a.status, a.role,
              p.player_id, p.display_name
         FROM accounts a JOIN players p ON p.account_id = a.account_id
         JOIN refresh_sessions s ON s.account_id = a.account_id
        WHERE a.account_id = ? AND s.session_id = ? AND s.revoked_at IS NULL
          AND s.expires_at > UTC_TIMESTAMP() AND a.status = 'active'
        LIMIT 1`,
      [payload.sub, payload.sid]
    );
    if (!rows[0]) {
      response.status(401).json({ error: "session_expired" });
      return;
    }
    response.json({ ok: true, account: publicAccount(rows[0]) });
  } catch {
    response.status(401).json({ error: "invalid_access_token" });
  }
});

export default router;
