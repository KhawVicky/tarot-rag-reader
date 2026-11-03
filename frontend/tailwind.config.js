/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#0b0d14",
        plum: "#171a22",
        violetInk: "#1a1e28",
        oracleGold: "#d6b86a",
        paleGold: "#f1eadc",
      },
      boxShadow: {
        tarot: "0 24px 80px rgba(0, 0, 0, 0.35)",
      },
      fontFamily: {
        display: ["Georgia", "Times New Roman", "serif"],
        body: ["Segoe UI", "Microsoft YaHei", "sans-serif"],
      },
    },
  },
  plugins: [],
};

