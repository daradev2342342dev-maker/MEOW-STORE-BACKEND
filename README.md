# MEOW-STORE-BACKEND

Express API for the MEOW STORE catalog, package editor, orders, payment integrations and top-ups. The storefront is maintained separately.

## Run locally

Use Node.js 24 and npm. Run the following from the repository root.

1. Run `npm ci`.
2. Copy `.env.example` to `.env` and replace the placeholders with your own settings.
3. For a new Supabase project, apply the SQL files in `supabase/migrations/` in numeric order. Review the optional seed data before applying it.
4. Run `npm test` and then `npm run dev`.
5. Check [API health](http://localhost:5050/api/health) and [games](http://localhost:5050/api/games). Health indicates that the process is responding. Verify provider and database connectivity separately.

## Hosting

- Use `npm ci` to install dependencies and `npm start` to run the server. Set `NODE_ENV=production` for external hosting. The service uses the host's PORT or 5050.
- Set FRONTEND_URL to the storefront origin without a trailing slash. Point the frontend's VITE_API_URL to the deployed backend URL ending in /api.
- Configure Supabase, VNGZZ, CutLuy and any enabled ABA integrations through the host's secret settings. Replace placeholder encryption and webhook secrets. Keep the Supabase service role key on the server.
- Use a single instance with persistent storage for the data directory. Local orders and provider package edits are stored there. A fresh checkout does not include those records.
- Use Supabase admin roles in production. Development mode accepts a local testing header and must stay private.
- Test payment callbacks and top-up fulfillment in a provider test environment before accepting live payments.
