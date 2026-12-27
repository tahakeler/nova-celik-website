/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#101a3a', soft: '#475170' },
        cobalt: { DEFAULT: '#1d4ed8', deep: '#122f8f', pale: '#dbe5ff' },
        leaf: { DEFAULT: '#267a1c', bright: '#8df07a' },
        dusk: '#ffe08a',
        line: '#d5daea',
      },
      fontFamily: { sans: ['var(--font-archivo)', 'Archivo', 'sans-serif'] },
      maxWidth: { page: '1240px' },
    },
  },
  plugins: [],
};
