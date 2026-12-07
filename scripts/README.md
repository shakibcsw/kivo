# Windows Android Build Fix Scripts

This directory contains automated scripts to resolve Windows-specific React Native / Expo C++ compilation issues.

## Problem Solved
1. **Windows MAX_PATH (260-character) limitation**:
   React Native autolinked packages (e.g. `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-safe-area-context`, `react-native-screens`) reference parent directory paths (`../Common`, `../shared`, etc.) in their CMake configurations. On Windows, Ninja concatenates these into full paths exceeding the 260-character ceiling, causing errors like:
   ```
   ninja: error: mkdir(...): No such file or directory
   ninja: error: Stat(...): Filename longer than 260 characters
   ```
2. **Ninja `build.ninja` dirty loop**:
   Resolved via `nodeLinker: hoisted` in `.npmrc` and `pnpm-workspace.yaml`.

## Scripts

### 1. `patch-windows-cmake.mjs` (Automated)
Cross-platform Node.js script. On Windows (`process.platform === 'win32'`), it:
- Creates local NTFS directory junctions inside `node_modules` native packages so parent traversal is not needed.
- Patches the `CMakeLists.txt` files to reference local junctions.
- Ensures `reactNativeArchitectures=arm64-v8a` is set in `gradle.properties` for fast single-ABI development builds.
- Safely skips on macOS / Linux.

**Usage:**
- Runs automatically after `pnpm install` via root `postinstall`.
- Manual fix:
  ```bash
  pnpm fix:android
  ```
- Clean `.cxx` caches & fix:
  ```bash
  pnpm clean:android
  ```

### 2. `setup-android.ps1` (PowerShell Helper)
Interactive PowerShell helper for Windows developers:
```powershell
# Run setup & check ADB
.\scripts\setup-android.ps1

# Clean .cxx caches & setup
.\scripts\setup-android.ps1 -Clean

# Connect to a wireless ADB device & setup
.\scripts\setup-android.ps1 -Device 192.168.0.101:33233
```
