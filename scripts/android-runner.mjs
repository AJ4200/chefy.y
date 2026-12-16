import { spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { delimiter, join } from "node:path"

const command = process.argv[2] || "run"
const sdkRoot = resolveAndroidSdk()

if (!sdkRoot) {
  console.error(`
Android SDK not found.

Install Android Studio, then open SDK Manager and install:
  1. Android 16 (API 36)
  2. Android SDK Platform-Tools
  3. Android SDK Build-Tools 36
  4. An Android 8+ emulator system image, or enable USB debugging on a phone

The default Windows SDK folder is:
  ${process.env.LOCALAPPDATA || "%LOCALAPPDATA%"}\\Android\\Sdk

Set these user environment variables and restart VS Code:
  ANDROID_HOME=${process.env.LOCALAPPDATA || "%LOCALAPPDATA%"}\\Android\\Sdk
  ANDROID_SDK_ROOT=%ANDROID_HOME%

Add to PATH:
  %ANDROID_HOME%\\platform-tools
  %ANDROID_HOME%\\emulator
  %ANDROID_HOME%\\cmdline-tools\\latest\\bin

Then run:
  pnpm mobile:doctor
  pnpm mobile:run
`.trim())
  process.exit(1)
}

if (command === "doctor") {
  console.log(`Android SDK: ${sdkRoot}`)
  console.log(`adb: ${existsSync(join(sdkRoot, "platform-tools", "adb.exe")) ? "available" : "missing"}`)
  console.log(`emulator: ${existsSync(join(sdkRoot, "emulator", "emulator.exe")) ? "available" : "missing"}`)
  console.log(`API 36: ${existsSync(join(sdkRoot, "platforms", "android-36")) ? "available" : "missing"}`)
  process.exit(0)
}

const pathEntries = [
  join(sdkRoot, "platform-tools"),
  join(sdkRoot, "emulator"),
  join(sdkRoot, "cmdline-tools", "latest", "bin"),
  join(sdkRoot, "tools", "bin"),
  process.env.PATH || "",
]

const result = spawnSync("pnpm", ["exec", "cap", command, "android"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: {
    ...process.env,
    ANDROID_HOME: sdkRoot,
    ANDROID_SDK_ROOT: sdkRoot,
    PATH: pathEntries.join(delimiter),
  },
})

process.exit(result.status ?? 1)

function resolveAndroidSdk() {
  const candidates = [
    process.env.ANDROID_SDK_ROOT,
    process.env.ANDROID_HOME,
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Android", "Sdk"),
    process.env.USERPROFILE && join(process.env.USERPROFILE, "AppData", "Local", "Android", "Sdk"),
    "C:\\Android\\Sdk",
  ].filter(Boolean)

  return candidates.find((candidate) =>
    typeof candidate === "string" &&
    existsSync(candidate) &&
    (existsSync(join(candidate, "platform-tools")) || existsSync(join(candidate, "platforms"))),
  )
}
