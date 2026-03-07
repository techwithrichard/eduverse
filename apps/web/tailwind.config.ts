import type { Config } from "tailwindcss";

const base = require("@eduverse/config/tailwind/base.js") as Config;

const config: Config = {
  ...base,
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    ...base.theme,
    extend: {
      ...(base.theme?.extend ?? {}),
      colors: {
        ...(base.theme?.extend?.colors ?? {}),
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        accent: "hsl(var(--accent))",
        secondary: "hsl(var(--secondary))",
        muted: "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        border: "hsl(var(--border))",
        card: "hsl(var(--card))",
        input: "hsl(var(--input))",
      },
    },
  },
};

export default config;
