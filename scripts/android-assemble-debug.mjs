#!/usr/bin/env node
/**
 * Cross-platform wrapper for `android/gradlew assembleDebug`.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const androidDir = path.join(root, '..', 'android');
const isWin = process.platform === 'win32';
const gradlew = path.join(androidDir, isWin ? 'gradlew.bat' : 'gradlew');

const r = spawnSync(gradlew, ['assembleDebug'], {
  cwd: androidDir,
  stdio: 'inherit',
  shell: isWin,
});

if (r.status !== 0) {
  process.exit(r.status ?? 1);
}

const apk = path.join(
  androidDir,
  'app',
  'build',
  'outputs',
  'apk',
  'debug',
  'app-debug.apk',
);
console.log(`\n[android] Debug APK: ${apk}`);