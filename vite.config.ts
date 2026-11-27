import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  // The preview bridge is a locally linked package; serve its build output directly so a rebuild
  // is picked up without clearing the dependency cache.
  optimizeDeps: { exclude: ["@scaffold-cms/preview"] },
  plugins: [devtools(), tailwindcss(), tanstackStart(), viteReact()],
});

export default config;
