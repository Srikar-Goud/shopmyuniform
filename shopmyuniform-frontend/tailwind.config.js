/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#124937", // brand blue - nav bar, headings, primary buttons
          light: "#21694e", // hover state
          dark: "#132f27", // near-black, used for body text
        },
        maroon: "#12664A", // accent orange - sale tags, category labels
        cream: "#FAFAF7", // light neutral page background
        mustard: "#F4B632", // accent orange/gold - highlights, badges
      },
      fontFamily: {
        display: ["DM Sans Variable", "sans-serif"],
        body: ["DM Sans Variable", "sans-serif"],
      },
    },
  },
  plugins: [],
};
