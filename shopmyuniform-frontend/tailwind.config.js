/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "rgb(var(--brand) / <alpha-value>)",
          light: "rgb(var(--hover) / <alpha-value>)",
          dark: "rgb(var(--ink) / <alpha-value>)",
        },
        white: "rgb(var(--surface) / <alpha-value>)",
        maroon: "rgb(var(--brand) / <alpha-value>)",
        cream: "rgb(var(--paper) / <alpha-value>)",
        mustard: "#D6AB65",
      },
      fontFamily: {
        display: ["Source Serif 4 Variable", "Georgia", "serif"],
        body: ["DM Sans Variable", "sans-serif"],
      },
    },
  },
  plugins: [],
};
