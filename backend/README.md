# SJNHS backend

Node.js and Express. The database is the Supabase project `sjnhs-system`. Student photos are in Cloudinary.

## Settings

Create `backend/.env` yourself, with one `NAME=value` per line. Keep it private.

| Name | Purpose | Where to find it |
|---|---|---|
| `PORT` | Backend port. Use `5000` (the frontend expects it) | Your choice |
| `FRONTEND_ORIGIN` | Website allowed to connect. `http://localhost:5173` while building | Your choice |
| `SUPABASE_URL` | Project address | Supabase, project API settings |
| `SUPABASE_PUBLISHABLE_KEY` | Checks logins | Supabase, API keys |
| `SUPABASE_SECRET_KEY` | Backend database access. Never share it | Supabase, API keys |
| `JWT_SECRET` | Signs logins. A random value of at least 32 characters. Never share it. Changing it logs everyone out | You create it |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary account name | Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | Cloudinary key | Cloudinary, API keys |
| `CLOUDINARY_API_SECRET` | Signs private uploads. Never share it | Cloudinary, API keys |

Also turn off public sign-ups in Supabase (Authentication settings). Accounts are created only by this system.

## Commands

| Command | Use |
|---|---|
| `npm run create-user` | Create the principal or a registrar |
| `npm run dev` | Start the backend while building |
| `npm start` | Start the backend |
| `npm run recover-principal` | When the principal forgot their own password |
| `npm test` | Run tests with stand-in services (no settings needed) |

## Online (Vercel)

- Two Vercel projects from this repository: root folder `frontend`, and root folder `backend`.
- Add the settings above to the **backend** project only, except `PORT`. Set `FRONTEND_ORIGIN` to the website address, with no `/` at the end. Use a different `JWT_SECRET` from your computer's. Redeploy after changing a setting.
- `backend/vercel.json` runs the backend in Singapore (`sin1`), beside the Supabase database. Running it far from the database makes every page slow.
- `frontend/vercel.json` sends `/api` to the backend's address. Change it there if that address changes.

The files in `database/` are a record of what is already applied to `sjnhs-system`. Do not run them there again.

Memorandums and orders store only a Google Drive link. `src/services/drivePdf.js` checks that it is a public PDF when it is saved.

Gate times are in `src/services/gateRules.js`. Absent and late rules are in `attendance_rows`, last changed in `database/004_afternoon_time_out.sql`.
