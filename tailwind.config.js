/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: 'rgb(var(--ff-cream) / <alpha-value>)',
          soft: 'rgb(var(--ff-cream-soft) / <alpha-value>)',
          deep: 'rgb(var(--ff-cream-deep) / <alpha-value>)',
        },
        sand: {
          DEFAULT: 'rgb(var(--ff-sand) / <alpha-value>)',
          strong: 'rgb(var(--ff-sand-strong) / <alpha-value>)',
        },
        royal: {
          DEFAULT: 'rgb(var(--ff-royal) / <alpha-value>)',
          dark: 'rgb(var(--ff-royal-dark) / <alpha-value>)',
          soft: 'rgb(var(--ff-royal-soft) / <alpha-value>)',
        },
        crimson: {
          DEFAULT: 'rgb(var(--ff-crimson) / <alpha-value>)',
          dark: 'rgb(var(--ff-crimson-dark) / <alpha-value>)',
          soft: 'rgb(var(--ff-crimson-soft) / <alpha-value>)',
        },
        pine: {
          DEFAULT: 'rgb(var(--ff-pine) / <alpha-value>)',
          soft: 'rgb(var(--ff-pine-soft) / <alpha-value>)',
        },
        ink: {
          DEFAULT: 'rgb(var(--ff-ink) / <alpha-value>)',
          muted: 'rgb(var(--ff-ink-muted) / <alpha-value>)',
          subtle: 'rgb(var(--ff-ink-subtle) / <alpha-value>)',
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
