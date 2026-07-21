/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Design language: a code editor / terminal at night. `ink` is the
        // background scale, `signal` is the amber "cursor" accent used
        // sparingly for the one interactive/brand moment per screen, and
        // `diffAdd` / `diffRemove` echo git's own diff colors - appropriate
        // here since the product's whole subject is developer activity.
        ink: {
          950: '#0a0e14',
          900: '#111722',
          800: '#1a2332',
          700: '#263245',
          600: '#3a4a63',
        },
        signal: {
          400: '#f2b94d',
          500: '#e8a63a',
          600: '#c98a24',
        },
        diffAdd: '#3fb950',
        diffRemove: '#f85149',
      },
      fontFamily: {
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};