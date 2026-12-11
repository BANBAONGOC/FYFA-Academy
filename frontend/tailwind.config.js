/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Cam lửa FYFA, cùng màu với trang chủ
        brand: {
          50: "#fff4ee",
          100: "#ffe4d8",
          200: "#fbc3ac",
          300: "#f69a77",
          400: "#ee5f31",
          500: "#d62d05",
          600: "#b52503",
          700: "#8c1d03"
        }
      }
    }
  },
  plugins: []
};
