# Farooquies

**Many generations. One family.** A private family app for sharing updates, exploring relationships, and preserving memories across generations.

## Stack

- **Web:** Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, React Flow, and Leaflet.
- **API:** Express REST API and Socket.IO, deployed as a Vercel Service alongside the Next.js frontend.
- **Data:** PostgreSQL with Prisma 7 and Neon.
- **Media:** Private Cloudflare R2 bucket with signed upload and download URLs.
- **Live events:** Socket.IO; set `REDIS_URL` for cross-instance family room broadcasts.
- **Scheduled work:** Vercel Cron calls the protected birthday reminder endpoint once a day.

## Local setup

1. Install Node.js 22.12 or newer. Copy `.env.example` to `.env` and configure the database and two separate JWT secrets.
2. Run `npm ci` and `npm run db:generate`.
3. Apply the initial schema with `npm run db:migrate`. For Neon, use the pooled URL in `DATABASE_URL` and the direct connection URL in `DIRECT_URL`.
4. Set `FAMILY_NAME`, `ADMIN_NAME`, `ADMIN_EMAIL`, and a 12+ character `ADMIN_PASSWORD`, then run `npm run admin:create`. Remove `ADMIN_PASSWORD` after the first administrator is created.
5. Run `npm run api:dev` and `npm run dev` in separate terminals. Open `http://localhost:3000`.

## Deploy on Vercel

The repository includes a Vercel Services configuration: the `web` service runs Next.js at `/`, and the `api` service runs Express at `/api`. Vercel Services is currently in beta; import this repository as one Vercel project and leave the project root at `.`. The Vercel config routes `/api/*` and `/health` to Express and all other paths to Next.js.

Add these environment variables in Vercel for Production (and Preview if needed):

- `DATABASE_URL`: Neon pooled connection URL.
- `DIRECT_URL`: Neon direct connection URL for migrations.
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`: separate random values, each at least 32 characters.
- `CRON_SECRET`: random value of at least 32 characters; Vercel sends it to the scheduled endpoint as a bearer token.
- `WEB_ORIGIN`: exact production Vercel origin, such as `https://your-project.vercel.app`.
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME` for private uploads.
- `REDIS_URL`: recommended for reliable Socket.IO broadcasts across Vercel instances. A Redis-compatible URL from a Vercel Marketplace integration works.
- `NEXT_PUBLIC_API_URL=/api` for the frontend service.

Optional push notifications also need Firebase Admin values (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) and the Firebase Web App values / VAPID key prefixed with `NEXT_PUBLIC_`.

Before inviting family members, apply migrations from your local checkout with the configured `.env` using `npm run db:deploy`, then create the first administrator with `npm run admin:create`. Keep `.env` out of Git and add secrets only through Vercel's environment variable settings.

The local origins `http://localhost:3000` and `http://localhost:3001` are configured for R2 uploads. After deployment, add your exact Vercel origin with `npm run r2:cors -- https://your-project.vercel.app`. This preserves existing CORS rules and allows signed `PUT`, `GET`, and `HEAD` requests with `Content-Type`. Keep the bucket private; the API only exposes short-lived signed URLs.

## API surface

`/health`, `/api/auth/*`, `/api/invites`, `/api/me`, `/api/members`, `/api/posts`, `/api/albums`, `/api/events`, `/api/media/*`, `/api/notifications`, `/api/devices`, and `/api/cron/birthdays`. The cron endpoint requires `Authorization: Bearer <CRON_SECRET>`.

## Product scope

The responsive family feed, media uploads, invite-only authentication, editable profiles and parent relationships, family tree, map, albums, event and birthday calendar, notifications, and PWA shell are implemented. REST and Socket.IO access are scoped to the signed-in family. The Vercel backend runs as a request service; no always-on Render server is required.
