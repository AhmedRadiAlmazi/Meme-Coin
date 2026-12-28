/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cosmic: {
          950: "#070B16",
          900: "#0B1020",
          800: "#121A33",
          700: "#1D2849",
        },
        falcon: {
          gold: "#F59E0B",
          cyan: "#22D3EE",
        },
      },
    },
  },
  plugins: [],
};
