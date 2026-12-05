/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ops: {
          950: '#0b1220',
          900: '#0f1a2e',
          800: '#152444',
          700: '#1c2f57',
          600: '#28407a',
        },
        signal: {
          low: '#2f9e6f',
          medium: '#d9a441',
          high: '#e07a3f',
          critical: '#d64545',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"IBM Plex Sans"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
