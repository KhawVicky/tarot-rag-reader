/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        midnight: "#090713",
        plum: "#25113f",
        violetInk: "#3b1768",
        oracleGold: "#d9b75f",
        paleGold: "#f4df9e",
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

