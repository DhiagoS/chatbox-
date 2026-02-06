/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#193CB8",
          dark: "#0f2a86"
        }
      }
    }
  },
  plugins: []
};
