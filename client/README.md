# QuizSprint — client

This is the React frontend. See the [project root README](../README.md) for full setup instructions and architecture notes — this file just covers client-specific commands.

```bash
npm install
npm run dev      # starts Vite on http://localhost:5173, proxying /api to http://localhost:5000
npm run build    # production build to dist/
npm run lint     # ESLint
```

Set `VITE_API_BASE_URL` (see `.env.example`) only if the API isn't reachable at the same origin under `/api` — not needed for local dev, since `vite.config.js` already proxies `/api` to the Express server.
