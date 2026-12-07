import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "Cognexa",
        short_name: "Cognexa",
        description: "AI-powered GATE CSE learning companion",
        start_url: "/",
        display: "standalone",
        theme_color: "#5B9EF5",
        background_color: "#F5F8FC",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icon-512-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [
          /^\/auth/,
          /^\/tutor/,
          /^\/learning/,
          /^\/content/,
          /^\/revision/,
          /^\/planner/,
          /^\/insights/,
        ],
        runtimeCaching: [
          {
            urlPattern:
              /\/content\/(topics\/[^/]+\/lesson|explainers\/[^/]+|concepts\/[^/]+\/explainers)/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "cognexa-public-content-v1",
              expiration: { maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
  },
  resolve: {
    alias: {
      "@app": path.resolve(__dirname, "src/app"),
      "@features": path.resolve(__dirname, "src/features"),
      "@shared": path.resolve(__dirname, "src/shared"),
    },
  },
});
