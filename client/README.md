# DocMaster — client

React 19 + Vite 7 + Tailwind CSS 4 front end.

```bash
cp .env.example .env   # point VITE_* at your running API
npm install
npm run dev
```

| Script | Does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |

The UI needs the API, worker, Valkey, and Qdrant running to do anything useful.
See the [project README](../README.md) for full setup.
