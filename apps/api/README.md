# Kivo API Service

The modular backend REST API powering the **Kivo** workspace across Web, Desktop, and Mobile. Built with Express 5, TypeScript, PostgreSQL connection pooling (`pg`), Google Gemini Generative AI (`@google/genai`), Passport.js Google OAuth 2.0 + JWT, and S3-compatible Object Storage.

---

## 🛠️ Tech Stack

- **Framework**: Express 5 (with Vercel serverless entrypoint at `api/index.ts`)
- **Language**: TypeScript 7.x
- **Database**: PostgreSQL with connection pooling (`pg` node-postgres)
- **AI Engine**: Google GenAI SDK (`@google/genai`) with automatic fallback (`gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite`)
- **Object Storage**: AWS S3 SDK (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`)
- **Authentication**: Passport.js Google OAuth 2.0, express-session & JWT Bearer tokens
- **Logging**: Winston & Morgan

---

## 📡 API Endpoints

All routes are mounted at `/`, `/api`, and `/api/v1`.

### 🩺 Health & Status

- `GET /api/health` — Service, PostgreSQL database, and S3 storage connectivity check.

### 📄 Pages & Documents

- `GET /api/pages` (alias `/api/documents`) — List workspace pages and hierarchical tree for the authenticated user.
- `POST /api/pages` — Create a new page or nested sub-page (with optional icon and cover image).
- `GET /api/pages/:id` — Fetch a single page by ID.
- `PUT /api/pages/:id` — Update page title, sanitized HTML content, parent, icon, or cover image.
- `DELETE /api/pages/:id` — Delete a page (and cascade to nested sub-pages).

### 🤖 Gemini AI & Workspace Agent

- `GET /api/ai/status` — Returns configured Gemini models and availability status.
- `POST /api/ai/generate` (alias `/api/ai/text`) — Generates a text response using Gemini models.
- `POST /api/ai/stream` — Streams real-time response chunks via Server-Sent Events (SSE).
- `POST /api/ai/chat` — Conversational workspace page agent with tool-calling (`search_pages`, `list_pages`, `read_page`, `create_page`, `update_page`, `replace_in_page`, `delete_page`) and SSE streaming.
- `POST /api/ai/inline` — Inline editor AI generation/rewriting for the current document.
- `GET /api/ai/chats` — List saved AI chat sessions for the user.
- `POST /api/ai/chats` — Create a new AI chat session.
- `GET /api/ai/chats/:chatId` — Retrieve a chat session and its message history.
- `DELETE /api/ai/chats/:chatId` — Delete an AI chat session.

### 🖼️ Images & Media Integrations

- `POST /api/images/upload-url` — Request a presigned upload URL for an editor/cover image.
- `POST /api/images` — Confirm image upload and persist image metadata.
- `GET /api/images/:id` — Retrieve image metadata.
- `GET /api/images/:id/file` — Serve or redirect to the stored image file.
- `GET /api/media/unsplash` — Search Unsplash photos for page covers and image blocks.
- `POST /api/media/unsplash/track` — Trigger Unsplash download tracking.
- `GET /api/media/giphy` — Search Giphy GIFs for page media.

### 📦 S3 Object Storage

- `GET /api/storage/status` — Returns storage bucket status and latency.
- `POST /api/storage/presigned-url` (alias `/api/storage/download-url`) — Generates a signed download URL.
- `POST /api/storage/upload-url` — Generates a signed direct upload (`PUT`) URL.
- `POST /api/storage/upload` — Direct server-side file upload.
- `DELETE /api/storage/file` — Deletes an object from the storage bucket.

### 🔐 Authentication

- `GET /api/auth/google` — Initiate Google OAuth 2.0 login (supports web redirect, desktop `kivo://` deep-link, and loopback callback).
- `GET /api/auth/google/callback` — Google OAuth 2.0 callback URL.
- `POST /api/auth/web/google` (alias `/api/auth/google`) — Verify Google OAuth token from the web client.
- `POST /api/auth/mobile/google` — Verify Google Sign-In ID token from the mobile client.
- `GET /api/auth/status` — Check current session/authentication status.
- `GET /api/auth/me` — Get current authenticated user profile (JWT or session).
- `POST /api/auth/logout` (alias `GET /api/auth/logout`) — Logout and terminate session.

---

## ⚙️ Environment Variables

Copy `apps/api/.env.example` to `apps/api/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Session & JWT
SESSION_SECRET=kivo-dev-session-secret-change-in-production
JWT_SECRET=kivo-dev-jwt-secret-change-in-production

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback

# Database (Neon PostgreSQL)
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

# Google Gemini AI
GEMINI_API_KEY=your-gemini-api-key

# S3-Compatible Object Storage (Neon Storage)
AWS_ENDPOINT_URL_S3=https://your-storage-endpoint.storage.neon.tech
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
AWS_REGION=ap-southeast-1
AWS_BUCKET_NAME=kivo

# Optional Media Integrations
UNSPLASH_ACCESS_KEY=your-unsplash-access-key
GIPHY_API_KEY=your-giphy-api-key
```

---

## 💻 Development

```bash
# Start development server with live TypeScript watch reload
pnpm --filter api dev

# Build production bundle
pnpm --filter api build

# Start built production server
pnpm --filter api start

# Typecheck
pnpm --filter api check-types
```
