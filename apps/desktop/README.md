# Kivo Desktop Client

The native cross-platform desktop application for **Kivo** (Windows, macOS, Linux), built with **Electron 30**, **Vite 5**, **React 19**, **Tailwind CSS v4**, and **`@repo/ui`**.

---

## 🛠️ Tech Stack

- **Runtime & Bundler**: Electron 30, `vite-plugin-electron`, Vite 5, `electron-builder`
- **UI**: React 19, Tailwind CSS v4, `@repo/ui` (`PageView`, `ChatView`, `PageTree`, Tiptap editor), Lucide Icons
- **Updates**: `electron-updater` configured for GitHub Releases (`shakibcsw/kivo`)

---

## ✨ Desktop-Specific Features

- **Native OAuth Flow**: Registers the `kivo://` custom protocol handler (`com.kivo.workspace`) and spawns a temporary local HTTP loopback server in `electron/main.ts` to receive Google OAuth tokens cleanly and forward them to the renderer via IPC (`auth:success`).
- **Single-Instance Lock**: Focuses the existing Kivo window and forwards `kivo://` deep links on Windows/macOS.
- **Cross-Platform Packaging**: Configured in `electron-builder.json5` for Windows (`nsis` x64 installer), macOS (`dmg`), and Linux (`AppImage`), with automated release builds in `.github/workflows/release-desktop.yml`.

---

## 💻 Development & Packaging

```bash
# Start Vite + Electron in development mode
pnpm --filter desktop dev

# Typecheck & build renderer + main process
pnpm --filter desktop build

# Build & package native installers locally (into apps/desktop/release/)
pnpm --filter desktop package

# Lint & typecheck
pnpm --filter desktop lint
pnpm --filter desktop check-types
```
