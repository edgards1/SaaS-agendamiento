import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-instrument-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-cormorant)", "Georgia", "serif"],
        mono: ["var(--font-jetbrains-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        obsidian: "#0A0807",
        espresso: "#14100E",
        chocolate: "#241613",
        marfil: "#F6F0EA",
        nude: "#E7D4C7",
        terracota: "#D7835B",
        "terracota-soft": "#E89B75",
      },
    },
  },
  plugins: [],
};

export default config;
