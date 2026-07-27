import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.lovable.gehaltsguide",
  appName: "gehalts-guide",
  webDir: "dist",
  server: {
    url: "https://99a17c06-c7d9-40db-a1a7-81e2353df3dc.lovableproject.com?forceHideBadge=true",
    cleartext: true,
  },
};

export default config;
