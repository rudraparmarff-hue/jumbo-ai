# Jumbo AI

A responsive AI chat application with a dark-first interface, multi-turn conversations, streaming answers, Markdown, syntax-highlighted code, and browser-local chat history.

## Features

- **Streaming chat:** token-by-token responses, typing indicator, stop generation, and regenerate.
- **Rich answers:** GitHub-flavored Markdown, tables, lists, math (KaTeX), syntax highlighting, and copy-code controls.
- **Chat management:** create, search, rename, delete, and switch between conversations.
- **Responsive UI:** collapsible desktop sidebar, mobile drawer, dark/light themes, and a sticky multiline composer.
- **Private API key handling:** the browser calls `/api/chat`; only the Node server reads `OPENAI_API_KEY`.
- **Local persistence:** conversations and theme are saved in the browser's local storage.
- **Future scale-up:** a starter PostgreSQL Prisma schema is included in `prisma/schema.prisma`.

## Requirements

- Node.js **20.19+** (or **22.12+**) and npm.
- An API key for the OpenAI API.

Vite's current setup guide documents the Node.js compatibility requirement. See [Vite — Getting Started](https://vite.dev/guide/).

## Quick start

1. **Install dependencies** from the project root:

   ```bash
   npm install
   ```

2. **Create your environment file** by copying `.env.example` to `.env`.

   macOS/Linux:

   ```bash
   cp .env.example .env
   ```

   Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. **Add your API key** to `.env`:

   ```dotenv
   OPENAI_API_KEY=your_real_api_key
   OPENAI_MODEL=gpt-4.1-mini
   PORT=8787
   CLIENT_ORIGIN=http://localhost:5173
   ```

   Keep this key private. Do not put it in client code, a `VITE_` variable, GitHub, or a public repository. The server reads the key from its environment only.

4. **Start Jumbo AI**:

   ```bash
   npm run dev
   ```

5. Open **http://localhost:5173** in your browser. The Vite development server proxies `/api` requests to the Express server on port `8787`.

The app can still open without an API key, but the server will show a setup message and AI responses will remain disabled until the key is configured.

## Production build

```bash
npm run build
npm start
```

The Express server serves the compiled `client/dist` app when that folder exists. Set `CLIENT_ORIGIN` to the exact origin serving your app (comma-separated origins are accepted), and keep `.env` out of source control. Use HTTPS when deploying.

## Environment variables

| Variable | Required | Description |
|---|---:|---|
| `OPENAI_API_KEY` | Yes for AI replies | Secret API key used by the server-side OpenAI SDK. |
| `OPENAI_MODEL` | No | Model name; defaults to `gpt-4.1-mini`. |
| `PORT` | No | Express port; defaults to `8787`. |
| `CLIENT_ORIGIN` | No | Allowed browser origin(s); defaults to `http://localhost:5173`. |
| `JUMBO_SYSTEM_PROMPT` | No | Overrides the built-in prompt in `server/systemPrompt.js`. |
| `DATABASE_URL` | No | PostgreSQL connection string reserved for future Prisma persistence. |

## Project structure

```text
jumbo-ai/
├── client/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       │   ├── Composer.jsx
│       │   ├── EmptyState.jsx
│       │   ├── Header.jsx
│       │   ├── MarkdownContent.jsx
│       │   ├── Message.jsx
│       │   └── Sidebar.jsx
│       ├── lib/
│       │   ├── api.js
│       │   ├── storage.js
│       │   └── utils.js
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
├── prisma/
│   └── schema.prisma
├── server/
│   ├── index.js
│   └── systemPrompt.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## How streaming and chat memory work

The browser sends the current conversation's user/assistant messages to `POST /api/chat`. The server prepends the system prompt and creates an OpenAI Chat Completions streaming request. It forwards text deltas to the browser as Server-Sent Events. The browser appends each delta to the current assistant message. The stop button aborts the browser request; the server listens for the disconnected response and aborts the upstream model request too.

The browser stores chat objects under versioned `localStorage` keys. This means chats stay in the same browser profile on the same device; they are not synced across devices and are not protected by accounts. Clearing browser storage removes them.

## System prompt

Edit `server/systemPrompt.js` to change Jumbo AI's default tone, accuracy expectations, or safety behavior. Alternatively, set `JUMBO_SYSTEM_PROMPT` in the server environment to override the default prompt without changing source code.

## Security and production notes

This is a useful single-user/local-development starter, not a complete multi-user production service. Before opening it to the public:

- Add authentication and per-user server-side chat storage. Never trust a client-supplied user ID.
- Consider storing chats in the included PostgreSQL/Prisma data model rather than local storage.
- Keep API keys in server environment secrets, rotate any key that is accidentally exposed, and set provider-side usage limits.
- Review rate limits for your deployment and consider a shared rate-limit store when running multiple server instances.
- Add request monitoring, abuse controls, privacy disclosures, and a data-retention policy.
- Configure HTTPS and the exact production `CLIENT_ORIGIN`.

The starter limits message history to the latest 30 messages, caps request bodies, applies an IP-based rate limit, and uses a 90-second request timeout. The demo intentionally has no login or database writes yet.

## Useful references

- [Vite setup guide](https://vite.dev/guide/)
- [OpenAI Node SDK](https://github.com/openai/openai-node)
- [OpenAI Node SDK streaming helpers](https://github.com/openai/openai-node/blob/main/docs/helpers.md)
