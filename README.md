> This README was adapted from the upstream Cordfriend AI documentation; Bubloo changes are Copyright 2026 Siddharth Kushwaha.

<p align="center">
    <img src="./website/public/branding/logo.svg" width="260px" alt="Bubloo" /><br />
    <h1 align="center">Bubloo</h1>
    <p align="center">AI companions shaped for your Discord community.</p>
</p>

Bubloo pairs a configurable Discord bot with a dashboard for creating server-specific names and personalities. The bot can respond to mentions and the `/talk` command, keep conversation context, apply its saved nickname with `/load-name`, and use time, weather, and web-search tools when configured.

## Features

- Create and manage a configured AI companion for a Discord server
- Customize its display name, persona, profile image, and conversation history
- Sign in with email/password, Google, or Discord
- Use local Ollama or the configured Groq cloud option for AI responses
- Provide optional time, weather, and web-search tools
- Manage bot and account settings in the dashboard

## Architecture

- `website/src`: Vue 3 dashboard built with Vite
- `website/server`: Express API, authentication, and MongoDB access
- `bot`: Go Discord bot and AI response engine
- MongoDB stores accounts, bot configuration, credentials, conversation history, and GridFS images

## Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- Go 1.26.10 (see `bot/go.mod`)
- MongoDB
- A Discord application and bot
- Google OAuth credentials and Discord OAuth credentials if using those sign-in options
- Ollama for local inference, or a Groq API key when cloud mode is enabled

## Local setup

For an exact Windows PowerShell setup and multi-terminal startup sequence, see [WINDOWS_LOCAL_SETUP.md](./WINDOWS_LOCAL_SETUP.md).

1. Clone your Bubloo repository and create local environment files without replacing existing files:

   ```powershell
   git clone <your-repository-url> bubloo
   cd bubloo
   if (-not (Test-Path '.\website\.env')) { Copy-Item '.\website\.env.example' '.\website\.env' }
   if (-not (Test-Path '.\bot\.env')) { Copy-Item '.\bot\.env.example' '.\bot\.env' }
   ```

2. Create or select a MongoDB database named `bubloo`. Put the same MongoDB connection string and database name in both environment files.

   If you are moving an existing installation, back up and migrate the full source database before switching. Include the `users`, `bots`, and `creds` collections and the `bot_images` GridFS files/chunks. Do not point the application at the new database until the migration is verified.

3. Configure `website/.env`:

   - Set `MONGODB_CONNECTION_STRING`, `MONGODB_DATABASE_NAME=bubloo`, and a strong `JWT_SECRET_KEY` and `SESSION_SECRET`.
   - Keep `VITE_API_BASE_URL` pointed at the API origin and set `CLIENT_URL` to the dashboard origin.
   - Set `VITE_DISCORD_CLIENT_ID` to your Discord application ID. It must match `DISCORD_CLIENT_ID`.
   - Configure Google and Discord client IDs/secrets and their callback URLs. Callback URLs must exactly match those registered with the OAuth providers.
   - Set a 32-byte hexadecimal `CRYPTO_SECRET_KEY` and 16-byte hexadecimal `CRYPTO_IV` for the website.
   - Set `PING_SECRET` to the same value used by the bot.

4. Configure `bot/.env`:

   - Set `DISCORD_TOKEN`, `MONGODB_CONNECTION_STRING`, `MONGODB_DATABASE_NAME=bubloo`, and the same 32-byte hexadecimal `CRYPTO_SECRET_KEY` used by the website.
   - `USE_CLOUD=false` uses the local OpenAI-compatible Ollama endpoint at `http://localhost:11434/v1/`. `USE_CLOUD=true` uses Groq and requires `GROQ_API_KEY`.
   - Set `SERVER_TO_PING` and `PING_SECRET` if the uptime heartbeat should be reported to the website API.

5. In Discord Developer Portal, configure the application name, description, application icon, and bot avatar. Upload `website/public/branding/discord-avatar.png` as the bot avatar. Enable the Message Content privileged intent; the bot also requests guild-message intent. Configure OAuth2 redirect URLs for dashboard sign-in.

6. Install frontend dependencies:

   ```powershell
   Set-Location website
   npm ci
   ```

The existing per-server bot form still requires Google AI, OpenWeatherMap, and Vyntr credential fields. Runtime model selection is controlled by `USE_CLOUD` and Ollama/Groq configuration; the stored Google AI field is not currently read by the Go response engine. This rebrand preserves that existing configuration and storage contract.

## Run locally

Use separate terminals from the repository root:

```powershell
Set-Location website
npm run dev
```

```powershell
Set-Location website
npm start
```

```powershell
Set-Location bot
go run ./cmd
```

The Vite dashboard listens on port `3006`; the sample API configuration uses `PORT=3005`. The local Ollama service must be running before the bot starts in local mode.

## Build and deployment

Build the dashboard and bot separately:

```powershell
Set-Location website
npm run build
```

```powershell
Set-Location bot
go build ./cmd
```

Deploy `website/dist` to a static host configured to serve `index.html` for SPA routes, deploy `website/server` as a Node.js service, and run the bot as a separate Go process. At build time, set `VITE_API_BASE_URL` and `VITE_DISCORD_CLIENT_ID`; on the API, set `CLIENT_URL`, OAuth callback URLs, MongoDB settings, and production secrets. Use HTTPS in production and configure provider redirect URLs to the deployed origins. Keep `.env` files and all tokens out of source control.

## Discord application setup

The bot registers its slash commands when it connects. The dashboard's bot invite uses `VITE_DISCORD_CLIENT_ID`; the OAuth application ID, bot token, avatar, description, redirect URLs, and privileged intent must be configured in your own Discord Developer Portal application. The OAuth credentials and bot token are not interchangeable.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for project conventions and pull request guidance.

## License

This repository is derived in part from Cordfriend AI. The original upstream copyright notice and Apache License 2.0 terms are preserved in [LICENSE](./LICENSE). Copyright 2026 Siddharth Kushwaha applies only to original Bubloo modifications and contributions; it does not claim ownership of inherited upstream work. Bubloo modifications are also distributed under Apache License 2.0. See [NOTICE](./NOTICE) for provenance details.
