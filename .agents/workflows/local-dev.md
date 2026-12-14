---
description: Start MarketPulse CRM frontend and backend locally
---

1. Ensure `frontend/.env` and `backend/.env` exist (copied from `.env.example`).
2. Verify all 9 Mongoose models compile:
   `npm.cmd --prefix backend run verify:models`
3. Start the Express backend (`http://localhost:5000/api/health`):
   `npm.cmd --prefix backend run dev`
4. Start the Vite frontend (`http://localhost:5173`):
   `npm.cmd --prefix frontend run dev`
