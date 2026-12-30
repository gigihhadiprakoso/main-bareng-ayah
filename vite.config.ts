import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Main Bareng Ayah",
        short_name: "Main Ayah",
        description: "Permainan gerak singkat untuk anak dan ayah.",
        theme_color: "#fff8e8",
        background_color: "#fff8e8",
        display: "standalone",
        start_url: "/",
        icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,webp,mp3,ogg,task,wasm}"],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/\@mediapipe\/tasks-vision\/.*$/i,
            handler: "CacheFirst",
            options: { cacheName: "mediapipe-wasm", expiration: { maxEntries: 12, maxAgeSeconds: 60 * 60 * 24 * 30 } }
          },
          {
            urlPattern: /^https:\/\/storage\.googleapis\.com\/mediapipe-models\/.*$/i,
            handler: "CacheFirst",
            options: { cacheName: "mediapipe-models", expiration: { maxEntries: 6, maxAgeSeconds: 60 * 60 * 24 * 30 } }
          }
        ]
      }
    })
  ]
});
