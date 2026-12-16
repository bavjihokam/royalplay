/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
    "./lib/**/*.{js,jsx}",
    "./hooks/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        rp: {
          bg: "#101318",
          surface: "#191F29",
          card: "#222B38",
          cardHover: "#283344",
          border: "#2D3849",
          green: "#18B978",
          greenDark: "#12935F",
          blue: "#2775E8",
          blueDark: "#1D5DC0",
          text: "#FFFFFF",
          muted: "#9AA5B5",
          amber: "#F5A623",
          red: "#EF4444",
        },
      },
      boxShadow: {
        "rp-card": "0 10px 28px -12px rgba(0, 0, 0, 0.65)",
        "rp-glow": "0 0 24px -6px rgba(24, 185, 120, 0.4)",
        "rp-blue": "0 0 24px -6px rgba(39, 117, 232, 0.38)",
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
