/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#171114",
        plum: "#241b1e",
        violetInk: "#302326",
        oracleGold: "#c9a86a",
        paleGold: "#f1e7d3",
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

