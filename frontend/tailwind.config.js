/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Sinhala"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', '"Noto Sans Sinhala"', 'sans-serif'],
        sinhala: ['"Noto Sans Sinhala"', '"Iskoola Pota"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#14215c',
        pen: '#2e4bd8',
        lotus: '#e4579a',
        lagoon: '#4fc8e8',
        leaf: '#2faf74',
        paper: '#f6f8ff',
        brand: {
          50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 300: '#a5b4fc', 400: '#818cf8',
          500: '#6366f1', 600: '#4f46e5', 700: '#4338ca', 800: '#3730a3', 900: '#312e81',
        },
      },
      boxShadow: { card: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)' },
    },
  },
  plugins: [],
};
