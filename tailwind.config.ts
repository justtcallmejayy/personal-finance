import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        surface: "var(--surface)",
        "surface-subtle": "var(--surface-subtle)",
        border: "var(--border)",
        "border-subtle": "var(--border-subtle)",
        // Strict, solid refined financial semantic accents (no neon or pastel gradients)
        income: {
          DEFAULT: "#059669", // emerald-600
          foreground: "#ffffff",
          subtle: "#ecfdf5", // emerald-50
          dark: "#10b981",
        },
        expense: {
          DEFAULT: "#dc2626", // red-600
          foreground: "#ffffff",
          subtle: "#fef2f2", // red-50
          dark: "#ef4444",
        },
        transfer: {
          DEFAULT: "#2563eb", // blue-600
          foreground: "#ffffff",
          subtle: "#eff6ff", // blue-50
          dark: "#3b82f6",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"SF Pro Text"',
          '"SF Pro Display"',
          "Segoe UI",
          "Roboto",
          "Helvetica",
          "Arial",
          "sans-serif",
        ],
        mono: [
          '"SF Mono"',
          "ui-monospace",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      spacing: {
        "safe-top": "env(safe-area-inset-top)",
        "safe-bottom": "env(safe-area-inset-bottom)",
        "safe-left": "env(safe-area-inset-left)",
        "safe-right": "env(safe-area-inset-right)",
      },
      borderRadius: {
        // Controlled, purposeful radius (no bubbly 32px pill cards)
        DEFAULT: "6px",
        md: "8px",
        lg: "10px",
      },
    },
  },
  plugins: [],
};

export default config;
