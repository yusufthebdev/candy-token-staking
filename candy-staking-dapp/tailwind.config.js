/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",              // ← looks at your HTML file
    "./src/**/*.{js,jsx,ts,tsx}" // ← looks at all your React files
  ],
  theme: {
    extend: {
      colors: {
        candy: "#FF0099",
        purple: "#9D00FF",
        blue: "#00D4FF",
      },
      animation: {
        'bounce-slow': 'bounce 6s infinite',
      },
      keyframes: {
        bounce: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-30px)' },
        }
      }
    },
  },
  plugins: [],
}