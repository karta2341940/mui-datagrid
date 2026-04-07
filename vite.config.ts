import { defineConfig, type LibraryFormats } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command }) => {
  const isDev = command === "serve";

  return {
    plugins: [react()],
    ...(isDev
      ? {
          root: "src/test/demo",
        }
      : {
          build: {
            lib: {
              entry: "src/index.tsx",
              name: "MuiDatagrid",
              formats: ["es", "cjs"] as LibraryFormats[],
              fileName: (format) =>
                `index.${format === "es" ? "js" : "cjs"}`,
            },
            rollupOptions: {
              external: [
                "react",
                "react-dom",
                "react/jsx-runtime",
                "@mui/material",
                "@mui/icons-material",
                "@mui/x-date-pickers",
                "@emotion/react",
                "@emotion/styled",
                "axios",
              ],
              output: {
                globals: {
                  react: "React",
                  "react-dom": "ReactDOM",
                  "react/jsx-runtime": "ReactJSXRuntime",
                  "@mui/material": "MuiMaterial",
                  "@mui/icons-material": "MuiIconsMaterial",
                  "@mui/x-date-pickers": "MuiXDatePickers",
                  "@emotion/react": "emotionReact",
                  "@emotion/styled": "emotionStyled",
                  axios: "axios",
                },
              },
            },
          },
        }),
  };
});
