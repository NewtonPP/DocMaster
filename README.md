# DocMaster

Upload a PDF, ask questions about it, get answers grounded in what the document
actually says.

DocMaster is a small, complete **RAG** (retrieval-augmented generation) app: a
React front end, an Express API, a background worker that indexes documents, and
a vector database that makes them searchable. Indexing runs on a queue, so
uploading a 200-page PDF never blocks the request.

---

## How it works

```mermaid
flowchart LR
  U["Browser<br/>React + Vite"]

  subgraph API["Express API"]
    UP["POST /file/upload"]
    CH["GET /chat"]
  end

  Q[("Valkey<br/>BullMQ queue")]
  W["Worker<br/>worker.js"]
  V[("Qdrant<br/>rag-collection")]
  AI["OpenAI"]

  U -->|"PDF"| UP
  UP -->|"job"| Q
  Q --> W
  W -->|"parse + embed"| AI
  W -->|"upsert vectors"| V

  U -->|"question"| CH
  CH -->|"embed query"| AI
  CH -->|"similarity search"| V
  V -->|"matching chunks"| CH
  CH -->|"chunks + question"| AI
  AI -->|"answer"| U
```

**Ingestion.** `POST /file/upload` takes the PDF with multer, writes it to
`server/uploads/`, pushes a job onto the `rag-queue` BullMQ queue, and returns
`202` immediately. The worker picks the job up, parses the PDF, embeds it with
`text-embedding-3-small`, and upserts the vectors into Qdrant.

**Retrieval.** `GET /chat?message=...` embeds the question, runs a similarity
search against Qdrant, injects the matching chunks into a system prompt, and
asks `gpt-4` to answer from that context alone.

The Qdrant collection (`rag-collection`) is created automatically on first use —
dimensions are inferred from the embedding model, distance is cosine. There is
no manual database setup.

---

## Tech stack

| Layer | Choice |
|---|---|
| Front end | React 19, Vite 7, Tailwind CSS 4, lucide-react |
| API | Node.js, Express 5 |
| Queue | BullMQ on Valkey (Redis-compatible) |
| Vector store | Qdrant |
| Models | OpenAI `text-embedding-3-small` (embeddings), `gpt-4` (answers) |
| Orchestration | LangChain (`@langchain/qdrant`, `@langchain/openai`, `@langchain/community`) |

---

## Prerequisites

- **Node.js 20.19+** (or 22.12+) and npm — required by Vite 7
- **Docker** with Compose — runs Valkey and Qdrant
- An **OpenAI API key** with credit available

---

## Setup

### 1. Start the infrastructure

```bash
docker compose up -d
```

This brings up two containers:

| Service | Port | Purpose |
|---|---|---|
| `valkey` | `6379` | BullMQ job queue |
| `qdrant` | `6333` | Vector database ([dashboard](http://localhost:6333/dashboard)) |

### 2. Configure and install the server

```bash
cd server
cp .env.example .env
```

Then open `server/.env` and fill in your key:

```bash
PORT=3000
OPEN_AI_API_KEY=sk-your-key-here
QDRANT_URL=http://localhost:6333
```

> **Note the variable name.** It is `OPEN_AI_API_KEY`, with an underscore
> between `OPEN` and `AI` — not the more common `OPENAI_API_KEY`. The wrong
> spelling fails at request time, not at startup.

> `PORT` has no fallback in the code. If you leave it unset the server binds to
> a random free port, and your front end will not find it.

Install dependencies:

```bash
npm install
```

### 3. Configure and install the client

```bash
cd client
cp .env.example .env
npm install
```

`client/.env` points the front end at the API. If you used `PORT=3000` above,
the defaults already match:

```bash
VITE_GET_CHAT_URL=http://localhost:3000/chat
VITE_POST_FILE_UPLOAD_URL=http://localhost:3000/file/upload
```

---

## Running locally

DocMaster needs **three processes** alongside Docker. Run each in its own
terminal:

```bash
# Terminal 1 — API server
cd server && npm start

# Terminal 2 — indexing worker
cd server && npm run dev:worker

# Terminal 3 — front end
cd client && npm run dev
```

Then open the URL Vite prints, usually **http://localhost:5173**.

The worker is not optional. Without it, uploads are queued but never indexed —
documents sit at *Indexing* in the sidebar forever and the chat has nothing to
retrieve.

### Verifying it works

1. Drop a PDF onto the sidebar dropzone.
2. The document card turns from **Indexing** to **Ready**.
3. Terminal 2 logs `Added`, then `<job id> has completed!`.
4. Ask a question about the document's contents.

---

## Environment variables

### `server/.env`

| Variable | Required | Example | Notes |
|---|---|---|---|
| `PORT` | yes | `3000` | No default — unset means a random port |
| `OPEN_AI_API_KEY` | yes | `sk-...` | Underscore spelling, as above |
| `QDRANT_URL` | yes | `http://localhost:6333` | Matches the Compose mapping |

Valkey's host and port are **hardcoded** to `localhost:6379` in
`server/server.js` and `server/worker.js`, as is the Qdrant collection name
`rag-collection`. Change them there if you need to.

### `client/.env`

| Variable | Required | Example |
|---|---|---|
| `VITE_GET_CHAT_URL` | yes | `http://localhost:3000/chat` |
| `VITE_POST_FILE_UPLOAD_URL` | yes | `http://localhost:3000/file/upload` |

Vite inlines `VITE_*` values into the bundle at build time, so they are public.
Keep real secrets out of `client/.env` — these two are URLs by design.

---

## Project structure

```
DocMaster/
├── docker-compose.yml          Valkey + Qdrant
├── server/
│   ├── server.js               Express API: /file/upload, /chat
│   ├── worker.js               BullMQ worker: parse → embed → upsert
│   └── uploads/                Uploaded PDFs (gitignored)
└── client/
    ├── index.html              Fonts, favicon, no-flash theme script
    ├── .env.example            Copy to .env
    └── src/
        ├── index.css           Design tokens, light/dark themes, animations
        ├── hooks/useTheme.js   Theme state + localStorage persistence
        ├── pages/ChatPage.jsx  Layout shell, app state, API calls
        └── components/
            ├── ChatComponent.jsx        Messages, composer, empty state
            ├── FileUploadComponent.jsx  Drag-and-drop upload, doc list
            └── BrandMark.jsx            Logo mark
```

---

## API reference

### `POST /file/upload`

Multipart form with a single `pdf` field.

```bash
curl -F "pdf=@./example.pdf" http://localhost:3000/file/upload
```

```json
{ "message": "File queued for indexing", "filename": "example.pdf" }
```

Returns `202` — the file is queued, not yet searchable.

### `GET /chat`

```bash
curl "http://localhost:3000/chat?message=Summarize%20this%20document"
```

```json
{ "message": "The document describes..." }
```

---

## Troubleshooting

| Symptom | Cause |
|---|---|
| Document stuck on *Indexing* | The worker isn't running — start Terminal 2 |
| `ECONNREFUSED 127.0.0.1:6379` | Valkey is down — `docker compose up -d` |
| `ECONNREFUSED 127.0.0.1:6333` | Qdrant is down, or `QDRANT_URL` is wrong |
| Chat returns a failed-request bubble | Check the server terminal; usually a bad or unfunded API key |
| `401 Incorrect API key provided` | Likely `OPENAI_API_KEY` instead of `OPEN_AI_API_KEY` |
| UI says a `VITE_` var is not configured | `client/.env` is missing — restart the dev server after creating it |
| Front end can't reach the API | `PORT` and the `VITE_*` URLs disagree |

Changes to `.env` files are only picked up on restart — for the client, Vite
must be restarted, not just refreshed.

---

## Known limitations

This is a learning/demo project, not a production deployment.

- **No authentication.** CORS is fully open and both endpoints are unprotected.
  Anyone who can reach the API can spend your OpenAI quota.
- **One shared collection.** Every upload lands in `rag-collection` with no
  per-user or per-document scoping, so questions retrieve across everything ever
  indexed.
- **Removing a document is cosmetic.** The X in the sidebar clears the card from
  the list; it does not delete the vectors from Qdrant or the file from
  `server/uploads/`.
- **No streaming.** Answers arrive in one piece after `gpt-4` finishes.
- **Uploads accumulate.** Nothing prunes `server/uploads/`.
- **Chat history isn't persisted** — it lives in React state and is lost on
  refresh, and previous turns are not sent back as context.
