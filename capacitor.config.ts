import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.astrivo.app",
  appName: "Astrivo",
  webDir: "dist",
  backgroundColor: "#080C17",
  server: {
    url: "https://studybuddy-vercel-ashen.vercel.app",
    androidScheme: "https",
    cleartext: false,
    errorPath: "offline.html",
    allowNavigation: ["studybuddy-vercel-ashen.vercel.app"],
  },
  android: {
    backgroundColor: "#080C17",
    allowMixedContent: false,
    initialFocus: true,
    buildOptions: {
      releaseType: "APK",
    },
  },
};

export default config;
