/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0b0e14",
          900: "#11151f",
          850: "#161b28",
          800: "#1d2333",
          700: "#2a3247",
          600: "#3a4560",
          300: "#9aa7c7",
          200: "#c3cde4",
          100: "#e6ebf5",
        },
      },
    },
  },
  plugins: [],
};
