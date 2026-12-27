<p align="center">
  <img src="./website/public/branding/logo.svg" width="220" alt="Bubloo logo" />
</p>

# Bubloo

> Your Discord's new favourite companion.

Bubloo is an AI-powered Discord companion with a web dashboard for configuring a bot's name, personality, and server integrations. The Discord bot can respond to mentions and `/talk`, retain conversation context for its server configuration, and use time, weather, and web-search tools.

## Features

- Create and edit server-specific companion settings from a Vue dashboard.
- Configure a display name, personality, profile image, Discord server ID, and administrator user ID.
- Sign in with email/password, Google, or Discord.
- Run AI responses with local Ollama or the optional Groq provider.
- Use time lookup, optional OpenWeatherMap weather, and optional Vyntr web search.
- Review or clear conversation history from bot settings and manage account settings.
- Apply the configured server nickname with `/load-name`.

Conversation history is currently stored with the server's bot configuration and shared across that server's conversations; it is not isolated by channel or Discord user. History has no automatic retention period in the current implementation.

## Screenshots

Screenshots are being added soon.

## Technology stack

| Area | Technology |
|---|---|
| Dashboard | Vue 3, Vite, Vue Router, Pinia |
| API and authentication | Node.js, Express, Passport |
| Database | MongoDB and GridFS |
| Discord bot | Go and DiscordGo |
| Local AI | Ollama through its OpenAI-compatible API |
| Optional hosted AI | Groq |

## Architecture

The browser dashboard sends requests to the Express API. The API handles authentication, account and bot configuration, image uploads, and MongoDB access. The Go bot connects to Discord and MongoDB, loads server configuration and conversation history, then calls the selected AI provider. Uploaded bot images use the `bot_images` GridFS bucket.

The website uses the `users`, `bots`, and `creds` collections. The bot and website must use the same MongoDB connection string and database name.

## Prerequisites

- Node.js `^20.19.0` or `>=22.12.0` (from `website/package.json`).
- Go 1.26.10 or a compatible later version (from `bot/go.mod`).
- A MongoDB server reachable by both the website API and the bot.
- A Discord application with a bot user and token.
- Google and Discord OAuth application credentials. The API initializes both OAuth strategies at startup.
- Ollama for local inference, or a Groq API key for hosted inference.

## Installation and setup

The following commands use PowerShell. Replace `<repository-url>` with the URL of the repository you cloned.

1. Clone the repository and create local environment files. Existing `.env` files are left untouched:

   ```powershell
   git clone <repository-url> bubloo
   cd bubloo
   if (-not (Test-Path '.\website\.env')) { Copy-Item '.\website\.env.example' '.\website\.env' }
   if (-not (Test-Path '.\bot\.env')) { Copy-Item '.\bot\.env.example' '.\bot\.env' }
   ```

2. Start MongoDB and configure `website/.env` and `bot/.env` as described below. Keep all credentials local; never commit either `.env` file.

3. Install the website dependencies:

   ```powershell
   Set-Location .\website
   npm ci
   ```

4. For local inference, install and start Ollama, then download the model used by the bot:

   ```powershell
   ollama pull qwen3.5:4b
   ```

`WINDOWS_LOCAL_SETUP.md` contains a longer Windows-specific setup and verification guide.

## Environment configuration

Use the existing `.env.example` files as templates. The values below are names and formats only; supply your own credentials and locally generated secrets.

### `website/.env`

| Variable | Purpose |
|---|---|
| `MONGODB_CONNECTION_STRING` | MongoDB connection string |
| `MONGODB_DATABASE_NAME` | Database name; defaults to `bubloo` |
| `PORT` | API port; use `3005` for local development |
| `VITE_API_BASE_URL` | API origin; use `http://localhost:3005` locally |
| `CLIENT_URL` | Dashboard origin; use `http://localhost:3006` locally |
| `VITE_DISCORD_CLIENT_ID` | Discord application ID used to create the invite link |
| `JWT_SECRET_KEY` | Locally generated JWT signing secret |
| `SESSION_SECRET` | Locally generated Express session secret |
| `CRYPTO_SECRET_KEY` | 32-byte key encoded as 64 hexadecimal characters |
| `CRYPTO_IV` | 16-byte value encoded as 32 hexadecimal characters |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Google OAuth application and callback; local callback: `http://localhost:3005/api/oauth2/callback/google/` |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_CALLBACK_URL` | Discord OAuth application and callback; local callback: `http://localhost:3005/api/oauth2/callback/discord/` |
| `PING_SECRET` | Shared with the bot when uptime reporting is used |
| `NODE_ENV` | Set to `development` locally |

Both OAuth strategies are initialized by the API, so configure both sets of OAuth values even if you primarily use password sign-in. Register callback URLs with the respective OAuth providers. `VITE_DISCORD_CLIENT_ID` must refer to the Discord application used by the bot. OAuth account linking requires the identity provider to mark the email address as verified.

Creating a bot requires Discord OAuth with the `guilds` scope. The Discord account must be linked to the signed-in Bubloo account, and the selected Discord user must have Administrator or Manage Server permission in the target server. A server-side snapshot of the Discord guild permissions is retained for up to 10 minutes; if it expires, sign in with Discord again before creating a bot.

### `bot/.env`

| Variable | Purpose |
|---|---|
| `DISCORD_TOKEN` | Token for your Discord bot application |
| `MONGODB_CONNECTION_STRING` | Same MongoDB connection string used by the website |
| `MONGODB_DATABASE_NAME` | Same database name used by the website; defaults to `bubloo` |
| `CRYPTO_SECRET_KEY` | Same 32-byte hexadecimal key used by the website |
| `USE_CLOUD` | `false` for local Ollama; `true` for Groq |
| `GROQ_API_KEY` | Required when `USE_CLOUD=true` |
| `SERVER_TO_PING` | Optional website uptime endpoint; local API URL is `http://localhost:3005/api/uptime/` |
| `PING_SECRET` | Same value as the website when uptime reporting is enabled |

Do not use the placeholders from `.env.example` as credentials. The dashboard's per-server settings also have optional weather and search credentials. The legacy per-server Google AI field is not used by the current Go inference path.

## Run locally

Start MongoDB and the selected inference service first. Open separate PowerShell terminals at the repository root and run one service block in each:

**API**

```powershell
Set-Location .\website
npm start
```

**Dashboard**

```powershell
Set-Location .\website
npm run dev
```

Open `http://localhost:3006`.

**Discord bot**

```powershell
Set-Location .\bot
go run ./cmd
```

Run the bot from the `bot` directory so Go's dotenv loader finds `bot/.env`. The API listens on the `PORT` value in `website/.env` (the example uses `3005`); Vite is configured for port `3006`.

To run the available checks:

```powershell
Set-Location .\website
npm run build
```

```powershell
Set-Location .\bot
go test ./...
go build ./cmd
```

## Discord bot setup

Create and configure your own Discord application in the Discord Developer Portal:

1. Add a bot user and set `DISCORD_TOKEN` in `bot/.env`.
2. Use the same application ID for `DISCORD_CLIENT_ID` and `VITE_DISCORD_CLIENT_ID`.
3. Enable the **Message Content** privileged intent. The bot also subscribes to guild message events.
4. In the Google and Discord developer consoles, configure redirect URLs to match `GOOGLE_CALLBACK_URL` and `DISCORD_CALLBACK_URL`.
5. Invite the bot to a test server with permissions to view/send messages, embed links, and manage its nickname if `/load-name` is needed.
6. The existing Bubloo avatar is [`website/public/branding/discord-avatar.png`](./website/public/branding/discord-avatar.png).

The application ID, bot token, and OAuth client credentials are different values and must not be interchanged.

## Available commands

| Command | Behavior |
|---|---|
| `/talk message:<text>` | Sends a prompt to the configured AI provider and replies in Discord |
| `/load-name` | Applies the configured bot name as its server nickname |
| `/fetch-neko` | Fetches from the external image service. Choose `husbando`, `kitsune`, `neko`, or `waifu`; quantity is optional and ranges from 1 to 10 (default 1). |

The bot also responds to messages that mention it. Weather and web search are AI tools, not separate Discord commands; their per-server credentials are optional.

## AI provider configuration

- **Ollama (default):** set `USE_CLOUD=false`, keep Ollama running locally, and pull `qwen3.5:4b`. The current bot uses `http://localhost:11434/v1/`; the endpoint and model are fixed in the current code.
- **Groq:** set `USE_CLOUD=true` and provide `GROQ_API_KEY`. The current code uses the Groq OpenAI-compatible API and `openai/gpt-oss-20b`.
- **Weather and web search:** configure the optional provider keys in that server's dashboard bot settings. Requests to an unconfigured tool return a configuration message.

## Project structure

```text
website/
  public/branding/    Bubloo logo, favicon, and Discord avatar
  src/                Vue dashboard and client-side services
  server/             Express API, authentication, and MongoDB utilities
  .env.example        Website environment template
bot/
  cmd/                Go application entry point
  internal/           Discord handlers, AI provider, storage, and tools
  .env.example        Bot environment template
WINDOWS_LOCAL_SETUP.md
LICENSE
NOTICE
```

## Troubleshooting

- **API cannot connect to MongoDB:** ensure the database server is running and both `.env` files use the same reachable `MONGODB_CONNECTION_STRING`.
- **Dashboard cannot reach the API:** verify `PORT`, `VITE_API_BASE_URL`, and `CLIENT_URL`; the local ports are `3005` for the API and `3006` for Vite.
- **OAuth redirects fail:** the callback URLs in `.env` must exactly match the registered provider URLs, and both OAuth strategies need their credentials configured.
- **Bot does not respond to messages:** check `DISCORD_TOKEN`, the Message Content intent, server permissions, and that the bot is connected to the expected server.
- **Local AI requests fail:** make sure Ollama is running and has `qwen3.5:4b` available. The bot currently connects to its local default URL.
- **Groq requests fail:** verify `USE_CLOUD=true` and that `GROQ_API_KEY` is set in `bot/.env`.
- **Weather or search is unavailable:** add the corresponding optional key in the server's bot settings; these integrations are not required for chat.

## Roadmap

These are areas for future work, not claims about existing features:

- Isolate conversation history by Discord channel and user, with an explicit retention policy.
- Add automated end-to-end coverage across the dashboard, API, MongoDB, Discord, and AI providers.
- Make AI endpoint/model settings and provider health more configurable.
- Expand deployment, backup/restore, and operational documentation.

## Contributing

Contributions are welcome. Please:

- Open an issue before large or behavior-changing work.
- Follow the repository's existing conventions and keep API/Discord behavior stable unless a change requires otherwise.
- Run the relevant checks (`npm run build` in `website`; `go test ./...` in `bot`).
- Describe user-visible changes and tests in your pull request; include screenshots for substantial UI changes.
- Never commit `.env` files, API keys, tokens, or user data.

See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for additional guidance.

## License

This project is distributed under the Apache License 2.0. See [`LICENSE`](./LICENSE) for the complete terms and [`NOTICE`](./NOTICE) for attribution notices. Copyright and attribution notices apply only to the portions they identify; no ownership of third-party material is claimed.
