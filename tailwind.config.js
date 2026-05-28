/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#172026",
        muted: "#5f6b74",
        line: "#dce3e8",
        panel: "#ffffff",
        bg: "#f5f7f8",
        accent: "#0f7a6f",
        "accent-strong": "#075f57",
        warn: "#b45309",
        danger: "#b42318"
      },
      fontFamily: {
        sans: ["Inter", "Arial", "Helvetica", "sans-serif"]
      }
    }
  },
  plugins: []
};
