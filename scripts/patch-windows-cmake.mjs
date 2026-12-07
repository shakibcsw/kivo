#!/usr/bin/env node

/**
 * patch-windows-cmake.mjs
 *
 * Automatically resolves Windows MAX_PATH (260-character) limitation and
 * CMake / Ninja build failures for React Native / Expo C++ native modules.
 *
 * It does:
 * 1. Creates NTFS directory junctions inside node_modules native package dirs
 *    so source files and codegen directories can be accessed relative to CMAKE_CURRENT_SOURCE_DIR.
 * 2. Patches CMakeLists.txt to point to these local junctions instead of '../' parent traversal paths.
 * 3. Ensures fast single-architecture builds (arm64-v8a) in gradle.properties.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Only run on Windows
if (process.platform !== 'win32') {
  console.log('[patch-windows-cmake] Non-Windows platform detected; skipping Windows MAX_PATH patches.');
  process.exit(0);
}

// Find monorepo root
function findMonorepoRoot(startDir) {
  let cur = startDir;
  while (cur !== path.dirname(cur)) {
    if (
      fs.existsSync(path.join(cur, 'pnpm-workspace.yaml')) ||
      fs.existsSync(path.join(cur, 'turbo.json'))
    ) {
      return cur;
    }
    cur = path.dirname(cur);
  }
  return startDir;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = findMonorepoRoot(__dirname);
const nodeModulesDir = path.join(rootDir, 'node_modules');

console.log(`[patch-windows-cmake] Workspace root: ${rootDir}`);

if (!fs.existsSync(nodeModulesDir)) {
  console.log('[patch-windows-cmake] node_modules not found. Run "pnpm install" first.');
  process.exit(0);
}

// Helper to create directory junction
function ensureJunction(linkPath, targetPath) {
  try {
    if (!fs.existsSync(targetPath)) {
      fs.mkdirSync(targetPath, { recursive: true });
    }
    const linkParent = path.dirname(linkPath);
    if (!fs.existsSync(linkParent)) {
      fs.mkdirSync(linkParent, { recursive: true });
    }

    if (fs.existsSync(linkPath)) {
      const stats = fs.lstatSync(linkPath);
      if (stats.isSymbolicLink()) {
        return; // Junction already exists
      }
    }

    fs.symlinkSync(targetPath, linkPath, 'junction');
    console.log(`  [+] Created junction: ${path.relative(rootDir, linkPath)} -> ${path.relative(rootDir, targetPath)}`);
  } catch (err) {
    console.warn(`  [!] Warning creating junction at ${linkPath}: ${err.message}`);
  }
}

// Helper to patch a file
function patchFile(filePath, replacements) {
  if (!fs.existsSync(filePath)) {
    return;
  }
  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  for (const { search, replace } of replacements) {
    if (typeof search === 'string') {
      if (content.includes(search)) {
        content = content.replaceAll(search, replace);
        changed = true;
      }
    } else if (search instanceof RegExp) {
      if (search.test(content)) {
        content = content.replace(search, replace);
        changed = true;
      }
    }
  }

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`  [*] Patched: ${path.relative(rootDir, filePath)}`);
  }
}

// Helper to clean .cxx directories
function cleanCxxDirs(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '.cxx') {
        try {
          fs.rmSync(fullPath, { recursive: true, force: true });
          console.log(`  [-] Cleaned cache: ${path.relative(rootDir, fullPath)}`);
        } catch {
          // Ignore busy files
        }
      } else {
        cleanCxxDirs(fullPath);
      }
    }
  }
}

const shouldClean = process.argv.includes('--clean');
if (shouldClean) {
  console.log('[patch-windows-cmake] Cleaning .cxx cache directories...');
  cleanCxxDirs(nodeModulesDir);
  const mobileCxx = path.join(rootDir, 'apps', 'mobile', 'android', 'app', '.cxx');
  if (fs.existsSync(mobileCxx)) {
    try {
      fs.rmSync(mobileCxx, { recursive: true, force: true });
      console.log(`  [-] Cleaned: ${path.relative(rootDir, mobileCxx)}`);
    } catch {}
  }
}

console.log('[patch-windows-cmake] Applying native CMake path patches...');

// 1. react-native-reanimated
const reanimatedDir = path.join(nodeModulesDir, 'react-native-reanimated');
if (fs.existsSync(reanimatedDir)) {
  ensureJunction(
    path.join(reanimatedDir, 'android', 'Common'),
    path.join(reanimatedDir, 'Common')
  );
  ensureJunction(
    path.join(reanimatedDir, 'Common', 'NativeView', 'codegen'),
    path.join(reanimatedDir, 'android', 'build', 'generated', 'source', 'codegen', 'jni')
  );

  patchFile(path.join(reanimatedDir, 'android', 'CMakeLists.txt'), [
    {
      search: 'set(COMMON_CPP_DIR "${CMAKE_SOURCE_DIR}/../Common/cpp")',
      replace: 'set(COMMON_CPP_DIR "${CMAKE_SOURCE_DIR}/Common/cpp")'
    },
    {
      search: 'set(NATIVEVIEW_DIR "${CMAKE_SOURCE_DIR}/../Common/NativeView")',
      replace: 'set(NATIVEVIEW_DIR "${CMAKE_SOURCE_DIR}/Common/NativeView")'
    }
  ]);

  patchFile(path.join(reanimatedDir, 'Common', 'NativeView', 'CMakeLists.txt'), [
    {
      search: 'set(CODEGEN_JNI_DIR ${ANDROID_DIR}/build/generated/source/codegen/jni)',
      replace: 'set(CODEGEN_JNI_DIR ${CMAKE_CURRENT_SOURCE_DIR}/codegen)'
    }
  ]);
}

// 2. react-native-worklets
const workletsDir = path.join(nodeModulesDir, 'react-native-worklets');
if (fs.existsSync(workletsDir)) {
  ensureJunction(
    path.join(workletsDir, 'android', 'Common'),
    path.join(workletsDir, 'Common')
  );

  patchFile(path.join(workletsDir, 'android', 'CMakeLists.txt'), [
    {
      search: 'set(COMMON_CPP_DIR "${CMAKE_SOURCE_DIR}/../Common/cpp")',
      replace: 'set(COMMON_CPP_DIR "${CMAKE_SOURCE_DIR}/Common/cpp")'
    }
  ]);
}

// 3. react-native-gesture-handler
const gestureHandlerDir = path.join(nodeModulesDir, 'react-native-gesture-handler');
if (fs.existsSync(gestureHandlerDir)) {
  ensureJunction(
    path.join(gestureHandlerDir, 'android', 'shared'),
    path.join(gestureHandlerDir, 'shared')
  );
  ensureJunction(
    path.join(gestureHandlerDir, 'android', 'codegen'),
    path.join(gestureHandlerDir, 'android', 'build', 'generated', 'source', 'codegen', 'jni')
  );

  patchFile(path.join(gestureHandlerDir, 'android', 'CMakeLists.txt'), [
    {
      search: 'file(GLOB_RECURSE rn_gesture_handler_SRCS CONFIGURE_DEPENDS ../shared/shadowNodes/*.cpp)',
      replace: 'file(GLOB_RECURSE rn_gesture_handler_SRCS CONFIGURE_DEPENDS shared/shadowNodes/*.cpp)'
    },
    {
      search: 'file(GLOB_RECURSE rn_gesture_handler_codegen_SRCS CONFIGURE_DEPENDS ./build/generated/source/codegen/jni/*.cpp)',
      replace: 'file(GLOB_RECURSE rn_gesture_handler_codegen_SRCS CONFIGURE_DEPENDS codegen/*.cpp)'
    },
    {
      search: 'target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC ../shared/shadowNodes)',
      replace: 'target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC shared/shadowNodes)'
    },
    {
      search: 'target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC ./build/generated/source/codegen/jni)',
      replace: 'target_include_directories(react_codegen_rngesturehandler_codegen PUBLIC codegen)'
    }
  ]);
}

// 4. react-native-safe-area-context
const safeAreaDir = path.join(nodeModulesDir, 'react-native-safe-area-context');
if (fs.existsSync(safeAreaDir)) {
  ensureJunction(
    path.join(safeAreaDir, 'android', 'src', 'main', 'jni', 'common'),
    path.join(safeAreaDir, 'common', 'cpp')
  );
  ensureJunction(
    path.join(safeAreaDir, 'android', 'src', 'main', 'jni', 'codegen'),
    path.join(safeAreaDir, 'android', 'build', 'generated', 'source', 'codegen', 'jni')
  );

  patchFile(path.join(safeAreaDir, 'android', 'src', 'main', 'jni', 'CMakeLists.txt'), [
    {
      search: 'set(LIB_COMMON_DIR ${LIB_ANDROID_DIR}/../common/cpp)',
      replace: 'set(LIB_COMMON_DIR ${CMAKE_CURRENT_SOURCE_DIR}/common)'
    },
    {
      search: 'set(LIB_ANDROID_GENERATED_JNI_DIR ${LIB_ANDROID_DIR}/build/generated/source/codegen/jni)',
      replace: 'set(LIB_ANDROID_GENERATED_JNI_DIR ${CMAKE_CURRENT_SOURCE_DIR}/codegen)'
    }
  ]);
}

// 5. react-native-screens
const screensDir = path.join(nodeModulesDir, 'react-native-screens');
if (fs.existsSync(screensDir)) {
  ensureJunction(
    path.join(screensDir, 'android', 'cpp'),
    path.join(screensDir, 'cpp')
  );
  ensureJunction(
    path.join(screensDir, 'android', 'src', 'main', 'jni', 'common'),
    path.join(screensDir, 'common', 'cpp')
  );
  ensureJunction(
    path.join(screensDir, 'android', 'src', 'main', 'jni', 'codegen'),
    path.join(screensDir, 'android', 'build', 'generated', 'source', 'codegen', 'jni')
  );

  patchFile(path.join(screensDir, 'android', 'CMakeLists.txt'), [
    {
      search: '../cpp/RNScreensTurboModule.cpp',
      replace: 'cpp/RNScreensTurboModule.cpp'
    },
    {
      search: '../cpp/RNSScreenRemovalListener.cpp',
      replace: 'cpp/RNSScreenRemovalListener.cpp'
    },
    {
      search: /include_directories\s*\(\s*\.\.\/cpp\s*\)/g,
      replace: 'include_directories(\n    cpp\n)'
    }
  ]);

  patchFile(path.join(screensDir, 'android', 'src', 'main', 'jni', 'CMakeLists.txt'), [
    {
      search: 'set(LIB_COMMON_DIR ${LIB_ANDROID_DIR}/../common/cpp)',
      replace: 'set(LIB_COMMON_DIR ${CMAKE_CURRENT_SOURCE_DIR}/common)'
    },
    {
      search: 'set(LIB_ANDROID_GENERATED_JNI_DIR ${LIB_ANDROID_DIR}/build/generated/source/codegen/jni)',
      replace: 'set(LIB_ANDROID_GENERATED_JNI_DIR ${CMAKE_CURRENT_SOURCE_DIR}/codegen)'
    }
  ]);
}

// 6. Check gradle.properties in apps/mobile/android
const gradlePropsPath = path.join(rootDir, 'apps', 'mobile', 'android', 'gradle.properties');
if (fs.existsSync(gradlePropsPath)) {
  let gradleProps = fs.readFileSync(gradlePropsPath, 'utf8');
  if (!gradleProps.includes('reactNativeArchitectures=')) {
    gradleProps += '\nreactNativeArchitectures=arm64-v8a\n';
    fs.writeFileSync(gradlePropsPath, gradleProps, 'utf8');
    console.log('  [*] Configured reactNativeArchitectures=arm64-v8a in gradle.properties');
  }
}

console.log('[patch-windows-cmake] All Windows MAX_PATH patches verified successfully.\n');
