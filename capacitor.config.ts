import type { CapacitorConfig } from "@capacitor/cli"

const config: CapacitorConfig = {
  appId: "com.aj4200.chefy",
  appName: "Chefy.Y",
  webDir: "capacitor-www",
  server: {
    url: process.env.CAPACITOR_SERVER_URL || "https://chefy-y.vercel.app",
    cleartext: false,
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#120b1c",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: false,
      backgroundColor: "#120b1c",
      showSpinner: false,
    },
  },
}

export default config
