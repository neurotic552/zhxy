/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        'comic-black': '#0D0D0D',
        'comic-violet': '#6A0DAD',
        'comic-indigo': '#4B0082',
        'comic-accent': '#FF4500',
      },
      fontFamily: {
        'bangers': ['Impact', '"Arial Black"', '"Segoe UI Black"', 'sans-serif'],
        'sans': ['"Microsoft YaHei"', '"PingFang SC"', '"Hiragino Sans GB"', '"Segoe UI"', 'sans-serif'],
      },
      backgroundImage: {
        'halftone': 'url("/halftone.png")', // We will use CSS radial-gradient instead of an image
      }
    },
  },
  plugins: [],
};
