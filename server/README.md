# Driftbound Server (development foundation)

The browser game remains the client. This folder contains the separate Node.js + TypeScript backend. MySQL is provided locally by XAMPP; phpMyAdmin is only the database administration UI.

## Requirements

- Node.js 22 LTS or newer
- XAMPP with MySQL running

## First-time setup

1. Start **MySQL** in the XAMPP Control Panel.
2. Open phpMyAdmin at http://localhost/phpmyadmin.
3. Import `database/migrations/001_identity.sql` (it creates the `driftbound` database and initial identity tables).
4. In this folder, copy `.env.example` to `.env`. Adjust the database username/password if your XAMPP setup differs.
5. Run `npm install`.
6. Run `npm run dev`.

The server binds to `127.0.0.1:3000` by default.

## Checks

- `GET http://127.0.0.1:3000/healthz` checks that the HTTP process is running.
- `GET http://127.0.0.1:3000/readyz` checks that the server can reach MySQL.

## Security notes

- Keep `.env` private; it contains server-only credentials.
- Never connect the browser directly to MySQL.
- The default host is loopback-only for local development.
- Do not expose this development server to the public internet.
- Authentication routes and password hashing will be added in the next implementation step. The current endpoints are health/readiness checks only.
