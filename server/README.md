# Driftbound Server

The browser game remains the client. This folder contains the separate Node.js + TypeScript backend. MySQL is provided locally by XAMPP; phpMyAdmin is only the database administration UI.

## Requirements

- Node.js 22 LTS or newer
- XAMPP with MySQL running

## First-time setup

1. Start **MySQL** in the XAMPP Control Panel.
2. Open phpMyAdmin at http://localhost/phpmyadmin.
3. Import migrations in order:
   - `database/migrations/001_identity.sql`
   - `database/migrations/002_refresh_sessions.sql`
4. Copy `.env.example` to `.env`.
5. Set a unique random `JWT_SECRET` of at least 32 characters. For example, generate one in PowerShell with:
   `[Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))`
6. Adjust the database username/password if your XAMPP setup differs.
7. Run `npm install`, then `npm run dev`.

The server binds to `127.0.0.1:3000` by default. Set `CORS_ORIGIN` to the exact origin serving the browser game.

## Endpoints

- `GET /healthz` — checks that the HTTP process is running.
- `GET /readyz` — checks that the server can reach MySQL.
- `POST /api/auth/register` — creates an account and its initial player.
- `POST /api/auth/login` — verifies username/email and password.
- `POST /api/auth/refresh` — rotates the HttpOnly refresh cookie and returns a new access token.
- `POST /api/auth/logout` — revokes the refresh session and clears the cookie.
- `GET /api/auth/me` — returns the account for a valid Bearer access token.

### Register

```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "player_one",
  "email": "player@example.com",
  "password": "a-long-password"
}
```

### Login

```http
POST /api/auth/login
Content-Type: application/json

{
  "identifier": "player_one",
  "password": "a-long-password"
}
```

Both successful register and login responses return an access token valid for 15 minutes. The refresh token is set in an HttpOnly, SameSite=Lax cookie scoped to `/api/auth`; browser requests must use `credentials: "include"`. The refresh token is stored in MySQL only as a SHA-256 hash and is rotated on refresh.

## Security notes

- Passwords are hashed with Argon2id; plaintext passwords are never stored.
- Authentication endpoints have a per-IP rate limit.
- Keep `.env` private; it contains server-only credentials.
- Never connect the browser directly to MySQL.
- The default host is loopback-only for local development.
- Do not expose this development server to the public internet. Configure HTTPS, secure cookies, production secrets, and appropriate origin settings before deployment.
