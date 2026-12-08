import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

const pathAliases = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  "@components": fileURLToPath(
    new URL("./src/components", import.meta.url),
  ),
  "@features": fileURLToPath(
    new URL("./src/features", import.meta.url),
  ),
  "@layouts": fileURLToPath(
    new URL("./src/layouts", import.meta.url),
  ),
  "@pages": fileURLToPath(
    new URL("./src/pages", import.meta.url),
  ),
  "@services": fileURLToPath(
    new URL("./src/services", import.meta.url),
  ),
  "@hooks": fileURLToPath(
    new URL("./src/hooks", import.meta.url),
  ),
  "@store": fileURLToPath(
    new URL("./src/store", import.meta.url),
  ),
  "@utils": fileURLToPath(
    new URL("./src/utils", import.meta.url),
  ),
  "@assets": fileURLToPath(
    new URL("./src/assets", import.meta.url),
  ),
  "@styles": fileURLToPath(
    new URL("./src/styles", import.meta.url),
  ),
  "@config": fileURLToPath(
    new URL("./src/config", import.meta.url),
  ),
};

function validatePublicEnvironment(env: Record<string, string>) {
  const apiUrl = env["VITE_API_BASE_URL"];

  if (apiUrl) {
    try {
      const parsed = new URL(apiUrl);

      if (
        parsed.protocol !== "http:" &&
        parsed.protocol !== "https:"
      ) {
        throw new Error("API URL must use HTTP or HTTPS.");
      }
    } catch {
      throw new Error(
        "Invalid VITE_API_BASE_URL. Provide an absolute HTTP(S) URL.",
      );
    }
  }

  const timeout = env["VITE_API_TIMEOUT_MS"];

  if (timeout !== undefined) {
    const parsedTimeout = Number(timeout);

    if (
      !Number.isInteger(parsedTimeout) ||
      parsedTimeout < 1000 ||
      parsedTimeout > 120000
    ) {
      throw new Error(
        "VITE_API_TIMEOUT_MS must be an integer between 1000 and 120000.",
      );
    }
  }

  const environment = env["VITE_APP_ENV"];

  if (
    environment &&
    !["development", "staging", "production"].includes(environment)
  ) {
    throw new Error(
      "VITE_APP_ENV must be development, staging, or production.",
    );
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, projectRoot, "VITE_");

  validatePublicEnvironment(env);

  const apiTarget = env["VITE_API_BASE_URL"]
    ? new URL(env["VITE_API_BASE_URL"]).origin
    : "http://localhost:8000";

  const wsTarget = env["VITE_WS_BASE_URL"] || "ws://localhost:8000/ws";

  const proxyTarget = new URL(wsTarget);

  if (
    proxyTarget.protocol !== "ws:" &&
    proxyTarget.protocol !== "wss:"
  ) {
    throw new Error(
      "VITE_WS_BASE_URL must use ws:// or wss://.",
    );
  }

  const websocketTarget = `${proxyTarget.protocol}//${proxyTarget.host}`;

  return {
    root: projectRoot,

    plugins: [
      react({
        jsxRuntime: "automatic",
      }),
    ],

    resolve: {
      alias: pathAliases,
      dedupe: ["react", "react-dom"],
    },

    server: {
      host: "0.0.0.0",
      port: 5173,
      strictPort: true,
      open: false,

      proxy: {
        "/api": {
          target: apiTarget,
          changeOrigin: true,
          secure: true,
        },

        "/ws": {
          target: websocketTarget,
          ws: true,
          changeOrigin: true,
          secure: true,
        },
      },

      headers: {
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
      },
    },

    preview: {
      host: "0.0.0.0",
      port: 4173,
      strictPort: true,
    },

    build: {
      outDir: "dist",
      emptyOutDir: true,
      sourcemap: mode !== "production",
      target: "es2022",
      minify: "esbuild",
      cssCodeSplit: true,
      reportCompressedSize: true,

      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) {
              return undefined;
            }

            if (
              id.includes("maplibre-gl") ||
              id.includes("@maplibre")
            ) {
              return "maps";
            }

            if (
              id.includes("recharts") ||
              id.includes("d3-")
            ) {
              return "charts";
            }

            if (
              id.includes("@tanstack") ||
              id.includes("react-router")
            ) {
              return "application-vendor";
            }

            if (
              id.includes("react-dom") ||
              id.includes("/react/")
            ) {
              return "react-vendor";
            }

            return undefined;
          },
        },
      },
    },

    optimizeDeps: {
      include: [
        "react",
        "react-dom",
        "react-router-dom",
        "@tanstack/react-query",
      ],
    },

    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      css: true,
      clearMocks: true,
      restoreMocks: true,
      coverage: {
        provider: "v8",
        reporter: ["text", "html", "lcov"],
        exclude: [
          "node_modules/",
          "dist/",
          "src/test/",
          "**/*.d.ts",
          "**/*.config.*",
        ],
      },
    },
  };
});
