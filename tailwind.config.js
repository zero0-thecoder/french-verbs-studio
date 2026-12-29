/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: '#FAF6EE',
          soft: '#F4EEE2',
          deep: '#EAE1D0',
        },
        sand: {
          DEFAULT: '#E2D8C7',
          strong: '#CEC1AC',
        },
        royal: {
          DEFAULT: '#14358A',
          dark: '#0E2666',
          soft: '#EBF0FA',
        },
        crimson: {
          DEFAULT: '#D61F34',
          dark: '#B01729',
          soft: '#FCEBED',
        },
        pine: {
          DEFAULT: '#0F6E56',
          soft: '#E8F4F0',
        },
        ink: {
          DEFAULT: '#172038',
          muted: '#535D73',
          subtle: '#757E91',
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
