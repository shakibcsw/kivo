# Kivo Mobile App

The cross-platform mobile client for **Kivo** (iOS, Android, and Expo Web), built with **Expo SDK 57**, **React Native 0.86**, **Expo Router**, and **TenTap** rich-text editing.

---

## 🛠️ Tech Stack

- **Framework**: Expo SDK 57, React Native 0.86, React 19, Expo Router (typed routes + React Compiler enabled)
- **Rich-Text Editor**: `@10play/tentap-editor` (Tiptap/ProseMirror bridge for React Native) with `react-native-keyboard-controller`
- **Authentication**: `@react-native-google-signin/google-signin` integrated with `apps/api` (`/api/auth/mobile/google`)
- **UI & System Integration**: `expo-image`, `expo-glass-effect`, `expo-navigation-bar`, `expo-system-ui`, `react-native-reanimated`, automatic light/dark theme sync

---

## 📱 App Screens (`src/app/`)

- `index.tsx` — Entry & Google Sign-In screen
- `home.tsx` — Authenticated user home screen and workspace navigation
- `editor.tsx` — Full-screen distraction-free TenTap rich-text document editor with formatting toolbar

---

## 💻 Development

Set `EXPO_PUBLIC_API_URL` to the same API origin used by the Web app when
pointing Mobile at a hosted or non-default backend. During Expo development,
Mobile uses the Metro host with port `5000` when no URL is configured.

```bash
# Start Expo Metro bundler
pnpm --filter mobile start

# Run on Android
pnpm --filter mobile android

# Run on iOS
pnpm --filter mobile ios

# Run on Web
pnpm --filter mobile web

# Lint & typecheck
pnpm --filter mobile lint
pnpm --filter mobile check-types
```

### Windows Android C++ / CMake Note

On Windows, React Native's autolinked native modules can hit the 260-character `MAX_PATH` limit in Ninja/CMake. This repository automatically runs `scripts/patch-windows-cmake.mjs` on `pnpm install` (`postinstall`), or you can run it manually:

```bash
pnpm --filter mobile fix:android
# Or from repo root:
pnpm fix:android
pnpm clean:android
```

See [scripts/README.md](../../scripts/README.md) for details.
