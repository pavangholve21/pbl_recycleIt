/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#2E7D32",
        "light-bg": "#F3FBF6",
        card: "#FFFFFF",
        accent: "#26A69A",
        "blue-highlight": "#4FC3F7",
        warning: "#FFB74D",
        success: "#66BB6A",
        error: "#EF5350",
        "text-primary": "#263238",
        "text-secondary": "#607D8B",
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
      },
      fontFamily: {
        sans: ["Inter", "Poppins", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
      },
    },
  },
  plugins: [],
};