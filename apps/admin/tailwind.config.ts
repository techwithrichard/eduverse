import type { Config } from "tailwindcss";

const base = require("@eduverse/config/tailwind/base.js") as Config;

const config: Config = {
  ...base,
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    ...base.theme,
    extend: {
      ...(base.theme?.extend ?? {}),
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        accent: "hsl(var(--accent))",
        secondary: "hsl(var(--secondary))",
        muted: "hsl(var(--muted))",
      },
    },
  },
};

export default config;
