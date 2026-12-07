<div align="center">

<img src="./assets/logo.svg" alt="Kivo Logo" width="120" />

# Kivo

**A minimalist, AI-powered notes, rich-text documents, and workspace ecosystem across web, desktop, mobile, and backend API.**

[![Turborepo](https://img.shields.io/badge/Turborepo-2.x-000000?logo=turborepo&logoColor=white)](https://turborepo.org)
[![Next.js](https://img.shields.io/badge/Next.js-16.x-black?logo=next.js&logoColor=white)](https://nextjs.org)
[![Electron](https://img.shields.io/badge/Electron-30.x-47848F?logo=electron&logoColor=white)](https://electronjs.org)
[![Expo](https://img.shields.io/badge/Expo-57.x-000020?logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-0.86-61DAFB?logo=react&logoColor=black)](https://reactnative.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![pnpm](https://img.shields.io/badge/pnpm-11.x-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

</div>

---

## 📌 Overview

**Kivo** is a fullstack, multi-platform workspace for distraction-free writing, hierarchical note-taking, and Gemini AI pair-writing—engineered as a unified **Turborepo** and **pnpm workspaces** monorepo.

### Key Capabilities

- **Rich-Text Document Canvas**: Block-based writing powered by **Tiptap** (web & desktop) and **TenTap** (mobile) with slash commands (`/`), block handles, tables, task lists, collapsible details, and embedded images.
- **Hierarchical Pages & Workspace Tree**: Nest pages and sub-pages infinitely with custom emoji icons, repositionable cover images (Unsplash, Giphy, or uploads), and instant workspace search.
- **Embedded Gemini AI (`Kivo AI`)**:
  - **Workspace Page Agent**: Conversational AI sidebar and dedicated chat view (`@google/genai`) with tool-calling to search, read, create, update, append, edit, and delete pages.
  - **Inline AI Prompt**: Generate or polish document content directly inside the editor with Server-Sent Events (SSE) streaming.
- **Cross-Platform Clients & Auth**: Seamless Google OAuth 2.0 authentication across Next.js web, Electron desktop (`kivo://` deep-link + loopback server), and Expo React Native mobile, backed by Express 5, PostgreSQL, and S3-compatible object storage.

---

## 🏗️ Monorepo Architecture

```
kivo/
├── apps/
│   ├── web/               # Next.js 16 Web App (Marketing site + AI Workspace, Port 3000)
│   ├── desktop/           # Electron 30 + Vite + React 19 Desktop Client
│   ├── mobile/            # Expo SDK 57 & React Native Mobile App (iOS / Android / Web)
│   └── api/               # Express 5 + PostgreSQL + Gemini AI + S3 Storage + Google OAuth (Port 5000)
├── packages/
│   ├── ui/                # Shared 60+ shadcn UI & Tiptap Workspace Library (@repo/ui)
│   ├── typescript-config/ # Monorepo TypeScript presets (@repo/typescript-config)
│   └── eslint-config/     # Monorepo ESLint presets (@repo/eslint-config)
├── scripts/               # Windows Android CMake MAX_PATH patch & ADB setup helpers
├── assets/                # Official brand identity & vector assets
├── .github/               # Issue templates, PR template & CI / release workflows
└── .vscode/               # Recommended workspace settings & extensions
```

---

## 🚀 Applications & Packages

### 📱 Applications

| Application   | Technology Stack                                                                      | Description                                                                                  | Dev Command                  | Port / Output           |
| :------------ | :------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------- | :--------------------------- | :---------------------- |
| **`web`**     | Next.js 16 (App Router), React 19, Tailwind CSS v4                                    | Landing pages, auth, and full AI workspace (`/home`, `/p/[pageId]`, `/c`, `/chats`)          | `pnpm --filter web dev`      | `http://localhost:3000` |
| **`desktop`** | Electron 30, Vite 5, React 19, Tailwind CSS v4                                        | Native Windows/macOS/Linux desktop app with `kivo://` OAuth deep-linking & `electron-updater` | `pnpm --filter desktop dev`  | Electron Desktop Window |
| **`mobile`**  | Expo SDK 57, React Native 0.86, Expo Router, TenTap                                   | Cross-platform mobile app (iOS, Android, Web) with native Google Sign-In & TenTap editor     | `pnpm --filter mobile start` | Expo Metro Bundler      |
| **`api`**     | Express 5, PostgreSQL (`pg`), Google GenAI (`@google/genai`), AWS S3 SDK, Passport.js | REST API for pages, Gemini AI agent/streaming, Google OAuth/JWT, S3 uploads & media proxies  | `pnpm --filter api dev`      | `http://localhost:5000` |

### 📦 Shared Packages

- **`@repo/ui`**: Shared component library featuring 60+ shadcn UI primitives, Tiptap rich-text editor (`TiptapEditor`, `SlashCommand`, `BlockHandle`), `PageView`, `PageTree`, `ChatView`, `HomeDashboard`, `AiSidebar`, `CoverPicker`, `IconPicker`, `SearchDialog`, and API client helpers.
- **`@repo/typescript-config`**: Centralized TypeScript configurations (`base.json`, `nextjs.json`, `react-library.json`).
- **`@repo/eslint-config`**: Shared ESLint rules (`base`, `next-js`, `react-internal`).

---

## 🛠️ Prerequisites

Ensure the following tools are installed on your environment:

- **Node.js**: `>= 24.0.0`
- **pnpm**: `>= 11.0.0` (Enable via `corepack enable pnpm` or install globally via `npm install -g pnpm`)

---

## ⚡ Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/shakibcsw/kivo.git
cd kivo
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment variables

Copy `apps/api/.env.example` to `apps/api/.env` and fill in your PostgreSQL (`DATABASE_URL`), Google OAuth, `GEMINI_API_KEY`, S3 storage, and optional Unsplash/Giphy keys. See [apps/api/README.md](./apps/api/README.md) for details.

### 4. Start development servers

Run all applications and services in parallel:

```bash
pnpm dev
```

Or target individual applications:

```bash
# Start Web client
pnpm --filter web dev

# Start Desktop client
pnpm --filter desktop dev

# Start Mobile app
pnpm --filter mobile start

# Start Backend API
pnpm --filter api dev
```

---

## 📜 Available Scripts

| Script                  | Command                                | Description                                              |
| :---------------------- | :------------------------------------- | :------------------------------------------------------- |
| **`pnpm dev`**          | `turbo run dev`                        | Start development servers across all workspaces          |
| **`pnpm build`**        | `turbo run build`                      | Build all apps and packages with dependency caching      |
| **`pnpm lint`**         | `turbo run lint`                       | Run ESLint across all projects                           |
| **`pnpm check-types`**  | `turbo run check-types`                | Run static TypeScript type checks                        |
| **`pnpm format`**       | `prettier --write "**/*.{ts,tsx,md}"`  | Format source code and documentation                     |
| **`pnpm fix:android`**  | `node scripts/patch-windows-cmake.mjs` | Patch React Native CMake paths for Windows Android builds |
| **`pnpm clean:android`**| `node scripts/patch-windows-cmake.mjs --clean` | Clean `.cxx` caches and re-apply Windows CMake patch |

---

## 🤝 Contributing

We welcome contributions from the community! Please read our [Contributing Guide](CONTRIBUTING.md) and [Code of Conduct](CODE_OF_CONDUCT.md) before submitting pull requests.

1. Fork the project.
2. Create your feature branch (`git checkout -b feature/amazing-feature`).
3. Commit your changes using conventional commit messages (`git commit -m 'feat: add amazing feature'`).
4. Push to the branch (`git push origin feature/amazing-feature`).
5. Open a Pull Request using our [PR Template](.github/pull_request_template.md).

---

## 📬 Contact & Support

For questions, collaborations, feature proposals, or security inquiries:

- **Author**: Shakib Khan
- **GitHub**: [@shakibcsw](https://github.com/shakibcsw)
- **Email**: [ichshakib@gmail.com](mailto:ichshakib@gmail.com)
- **Repository**: [https://github.com/shakibcsw/kivo](https://github.com/shakibcsw/kivo)
- **Issues & Discussions**: [GitHub Issues](https://github.com/shakibcsw/kivo/issues)

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.
