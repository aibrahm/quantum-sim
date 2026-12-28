/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Montreal UI", "Helvetica Neue", "TeX Gyre Heros", "Arial", "sans-serif"],
        mono: ['"Victor Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        // Neutral interface palette
        gray: {
          10: '#f4f4f4',
          20: '#e0e0e0',
          30: '#c6c6c6',
          40: '#a8a8a8',
          50: '#707070',
          60: '#6f6f6f',
          70: '#525252',
          80: '#393939',
          90: '#262626',
          100: '#161616',
        },
        blue: {
          10: '#f4f4f4',
          20: '#dedede',
          60: '#171717',
          70: '#383838',
        },
        red: {
          10: '#fff1f1',
          60: '#da1e28',
        },
        green: {
          50: '#396448',
        },
        yellow: {
          30: '#f1c21b',
        },
        // Hairline border
        line: '#e0e0e0',
        // Gate family fills (flat, Composer-style)
        gate: {
          pauli: '#405979',
          h: '#874c45',
          phase: '#66517f',
          rot: '#9ecfc8',
          ctrl: '#396448',
          meas: '#707070',
        },
      },
    },
  },
  plugins: [],
}
