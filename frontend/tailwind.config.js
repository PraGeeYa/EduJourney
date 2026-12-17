/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Bricolage Grotesque Variable"', '"Noto Sans Sinhala"', 'system-ui', 'sans-serif'],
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
          50: '#eff3ff', 100: '#dfe6ff', 200: '#c3cffd', 300: '#9db0fa', 400: '#6f88f2',
          500: '#4a66e6', 600: '#2e4bd8', 700: '#2539b0', 800: '#1f2f8c', 900: '#14215c',
        },
      },
      boxShadow: { card: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)' },
    },
  },
  plugins: [],
};
