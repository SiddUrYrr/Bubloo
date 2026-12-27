# Bubloo local development on Windows

This guide uses PowerShell and keeps secret values in local, ignored `.env` files. Do not paste tokens, passwords, API keys, or connection strings into chat or commit them.

## Prerequisites

| Component | Requirement | Current workspace check |
|---|---|---|
| Node.js | `^20.19.0` or `>=22.12.0` | Node `v24.15.0` detected |
| npm | Bundled with Node; lockfile install uses `npm ci` | npm `11.19.0` detected |
| Go | `1.26.10` per `bot/go.mod` | Go `1.27.5` detected at `C:\Program Files\Go`; not on PATH |
| MongoDB | MongoDB server 5.0+ reachable by both apps; Go client enables Stable API v1 | Local service running; local ping passed |
| Ollama | Needed only for local inference; model `qwen3.5:4b` | Not installed or listening locally |
| Discord application | Bot token, application ID, OAuth setup, Message Content intent | Must be configured in Discord Developer Portal |

You can use a MongoDB server on this machine or a hosted MongoDB deployment. The database server is required before starting the API or bot. `mongosh` is useful for manual checks but is not required by the application.

## 1. Create local environment files without overwriting existing files

From PowerShell:

```powershell
Set-Location 'D:\discord bot'

if (-not (Test-Path '.\website\.env')) {
    Copy-Item '.\website\.env.example' '.\website\.env'
}

if (-not (Test-Path '.\bot\.env')) {
    Copy-Item '.\bot\.env.example' '.\bot\.env'
}
```

These commands preserve existing `.env` files. Edit the new or existing files locally; do not share their values. `.env` files are ignored by Git.

## 2. Configure `website/.env`

Set these variable names:

| Variable | Local development purpose |
|---|---|
| `MONGODB_CONNECTION_STRING` | MongoDB connection string |
| `MONGODB_DATABASE_NAME` | Set to `bubloo` |
| `PORT` | API port; use `3005` |
| `VITE_API_BASE_URL` | API origin; use `http://localhost:3005` |
| `CLIENT_URL` | Vite origin; use `http://localhost:3006` |
| `JWT_SECRET_KEY` | Locally generated JWT signing secret |
| `SESSION_SECRET` | Locally generated Express session secret |
| `CRYPTO_SECRET_KEY` | 32-byte hexadecimal key; use the same key in `bot/.env` |
| `CRYPTO_IV` | 16-byte hexadecimal initialization vector |
| `GOOGLE_CLIENT_ID` | Required to initialize the Google OAuth strategy |
| `DISCORD_CLIENT_ID` | Required to initialize the Discord OAuth strategy |
| `GOOGLE_CLIENT_SECRET` | Needed for Google OAuth sign-in |
| `DISCORD_CLIENT_SECRET` | Needed for Discord OAuth sign-in |
| `GOOGLE_CALLBACK_URL` | `http://localhost:3005/api/oauth2/callback/google/` |
| `DISCORD_CALLBACK_URL` | `http://localhost:3005/api/oauth2/callback/discord/` |
| `VITE_DISCORD_CLIENT_ID` | Your Discord application ID; required to create/invite a bot |
| `NODE_ENV` | Use `development` |
| `PING_SECRET` | Shared with `bot/.env` if reporting uptime |

Both OAuth client IDs must be present for the API to initialize its strategies, even if you plan to sign in only with email/password. Configure OAuth secrets and callback URLs as well if you will use Google or Discord sign-in. Register the callback URLs with the corresponding providers.

## 3. Configure `bot/.env`

Set these variable names:

| Variable | Local development purpose |
|---|---|
| `DISCORD_TOKEN` | Token for your own Discord bot application |
| `MONGODB_CONNECTION_STRING` | Same MongoDB connection string as the website |
| `MONGODB_DATABASE_NAME` | Set to `bubloo` |
| `CRYPTO_SECRET_KEY` | Same 32-byte hexadecimal key as the website |
| `USE_CLOUD` | `false` for local Ollama; `true` for Groq |
| `GROQ_API_KEY` | Required only when `USE_CLOUD=true` |
| `SERVER_TO_PING` | Optional uptime API URL: `http://localhost:3005/api/uptime/` |
| `PING_SECRET` | Same value as the website when uptime reporting is enabled |

For local inference, install Ollama, download the `qwen3.5:4b` model once with `ollama pull qwen3.5:4b`, and keep the Ollama service running. For Groq, set cloud mode and configure its key locally instead; Ollama is then not required.

The dashboard's per-server bot form separately requests Google AI, OpenWeatherMap, and Vyntr credentials. These are stored with that bot configuration, not in `.env`. The current Go response engine selects Ollama/Groq from the bot environment; it does not read the stored Google AI field.

## 4. Start the services

Use separate PowerShell windows. Start MongoDB and the chosen inference service first.

**MongoDB service** (if MongoDB Community Server is installed as a Windows service):

```powershell
$mongoService = Get-Service MongoDB -ErrorAction SilentlyContinue
if (-not $mongoService) {
    Write-Error 'MongoDB service is not installed.'
} elseif ($mongoService.Status -ne 'Running') {
    Start-Service MongoDB
}
```

Starting the service may require an elevated PowerShell window. If using hosted MongoDB, skip this and ensure it is reachable using its connection string instead.

**Terminal 1 — API:**

```powershell
Set-Location 'D:\discord bot\website'
npm start
```

The API connects to MongoDB before it starts listening on port `3005`.

**Terminal 2 — Vite dashboard:**

```powershell
Set-Location 'D:\discord bot\website'
npm run dev
```

Open `http://localhost:3006`.

**Terminal 3 — Discord bot:**

```powershell
Set-Location 'D:\discord bot\bot'
& 'C:\Program Files\Go\bin\go.exe' run ./cmd
```

Run the bot from the `bot` directory so Go's dotenv loader finds `bot/.env`. Once connected, it registers `/talk`, `/load-name`, and `/fetch-neko`.
Go is not currently on PATH in this Windows environment. The command above uses its detected install path; alternatively, add `C:\Program Files\Go\bin` to PATH and reopen PowerShell.

## Database initialization

Set both services to the same database name (`bubloo`) and connection string. MongoDB database/collection storage is initialized lazily by the application; there is no separate migration or seed command. The API uses the `users`, `bots`, and `creds` collections and a GridFS bucket named `bot_images`. Back up and migrate existing data before switching an existing installation to the new database.

## Build and basic checks

```powershell
Set-Location 'D:\discord bot\website'
npm ci
npm run build
Get-ChildItem .\server -Recurse -Filter '*.cjs' | ForEach-Object { node --check $_.FullName }
```

With Go installed at the version required by `bot/go.mod` (use the full path here if Go is not on PATH):

```powershell
Set-Location 'D:\discord bot\bot'
& 'C:\Program Files\Go\bin\go.exe' mod download
& 'C:\Program Files\Go\bin\go.exe' test ./...
& 'C:\Program Files\Go\bin\go.exe' build ./cmd
```

## End-to-end verification

1. Confirm MongoDB is reachable on the configured host/port and the API logs a successful MongoDB connection before listening.
2. Load the dashboard at `http://localhost:3006`; sign up or sign in and open the dashboard.
3. Configure your Discord app name, description, avatar, OAuth redirect URLs, bot token, and Message Content privileged intent in Discord Developer Portal. Keep `DISCORD_CLIENT_ID` and `VITE_DISCORD_CLIENT_ID` aligned with that application.
4. Create a bot in the dashboard, complete the invite, and confirm the bot joins your test server.
5. Try `/talk` and mention the bot in a channel where it can read and send messages. Confirm the selected Ollama/Groq service is available.
6. Configure weather/search credentials before testing those tools; test `/load-name` after setting a bot name.

The repository does not include automated integration tests. A successful frontend build or API syntax check alone does not verify MongoDB, OAuth, or Discord behavior.
