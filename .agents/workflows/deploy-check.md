---
description: Pre-push deployment and security validation for MarketPulse CRM
---

1. Lint the React frontend:
   `npm.cmd --prefix frontend run lint`
2. Build the production frontend bundle (`frontend/dist/`):
   `npm.cmd --prefix frontend run build`
3. Run backend syntax & model verification:
   `npm.cmd --prefix backend run verify:models`
4. Audit backend dependencies for vulnerabilities:
   `npm.cmd --prefix backend audit`
5. Confirm `git status` excludes `frontend/.env`, `backend/.env`, `node_modules/`, and `dist/`.
6. Ensure Netlify **Base directory** is `frontend` and Render **Root Directory** is `backend`.
