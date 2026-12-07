# Kivo Web Application

The web application for **Kivo** — combining the public product marketing site with the authenticated AI workspace for rich-text notes, nested pages, and Gemini AI chat. Built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, and **`@repo/ui`**.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 16 (App Router, `next-safe-action`, MDX)
- **UI & Styling**: React 19, Tailwind CSS v4, `@repo/ui` (shadcn/ui primitives + Tiptap editor), Lucide Icons, `next-themes`
- **Validation & Forms**: `react-hook-form`, `@hookform/resolvers`, `zod`
- **Motion & Media**: `motion`, `embla-carousel-react`, `react-fast-marquee`

---

## 🗺️ Routes Overview

### Public Marketing & Auth Routes

- `/` — Landing page (Hero, Logos, Features, Resource Allocation, Testimonials, Pricing, FAQ)
- `/about`, `/pricing`, `/faq`, `/contact`, `/privacy` — Product, pricing, support, and MDX privacy policy pages
- `/login`, `/signup` — Google OAuth authentication views

### Authenticated Workspace Routes

- `/home` — Workspace home dashboard (`HomeDashboard`) with recent pages and quick actions
- `/p/[pageId]` — Hierarchical rich-text document editor (`PageView` + Tiptap + inline AI + `AiSidebar`)
- `/c`, `/c/[chatId]`, `/chats`, `/chats/[chatId]` — Dedicated Gemini AI workspace chat (`ChatView`) with streaming responses and clickable page action cards

---

## 💻 Development

Make sure dependencies are installed from the monorepo root (`pnpm install`) and the backend API (`apps/api`) is running if testing authenticated workspace features.

```bash
# Start Next.js dev server on http://localhost:3000
pnpm --filter web dev

# Build for production
pnpm --filter web build

# Start production server
pnpm --filter web start

# Lint (zero warnings allowed)
pnpm --filter web lint

# Generate Next.js types and typecheck
pnpm --filter web check-types
```
