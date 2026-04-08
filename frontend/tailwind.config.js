/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
        body: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        ink: {
          950: '#0a0a0f',
          900: '#111118',
          800: '#1a1a24',
          700: '#252535',
          600: '#363650',
        },
        slate: {
          muted: '#8888aa',
          DEFAULT: '#aaaacc',
          light: '#ccccee',
        },
        signal: {
          DEFAULT: '#e8f048',
          dim: '#b0b830',
        },
        risk: {
          low: '#4ade80',
          mid: '#fb923c',
          high: '#f43f5e',
        },
        accent: {
          blue: '#5b8fff',
          purple: '#a78bfa',
          teal: '#2dd4bf',
        },
      },
    },
  },
  plugins: [],
};
