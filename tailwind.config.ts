import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        novaro: {
          black: "#080808",
          charcoal: "#171717",
          darkgrey: "#202020",
          card: "#121212",
          border: "#2A2A2A",
          silver: "#C0C0C0",
          lightSilver: "#E5E5E5",
          white: "#F5F5F5",
          accent: "#FFFFFF",
          muted: "#888888",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        display: ["var(--font-space-grotesk)", "sans-serif"],
      },
      backgroundImage: {
        "metallic-gradient":
          "linear-gradient(135deg, #E5E5E5 0%, #C0C0C0 50%, #8A8A8A 100%)",
        "dark-gradient":
          "linear-gradient(180deg, #171717 0%, #080808 100%)",
        "glass-gradient":
          "linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%)",
      },
      boxShadow: {
        "glow-sm": "0 0 15px rgba(192, 192, 192, 0.15)",
        "glow-md": "0 0 30px rgba(192, 192, 192, 0.25)",
        "glow-lg": "0 0 50px rgba(192, 192, 192, 0.35)",
        "card": "0 10px 30px -10px rgba(0, 0, 0, 0.7)",
      },
      animation: {
        "float": "float 6s ease-in-out infinite",
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "shimmer": "shimmer 2.5s infinite linear",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-12px) rotate(1deg)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
