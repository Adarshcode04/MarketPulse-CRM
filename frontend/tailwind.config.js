/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        navy: {
          900: '#0F172A',
          700: '#334155',
          600: '#475569',
        },
        brand: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          400: '#818CF8',
          500: '#5B5CE2',
          600: '#4F50D6',
          700: '#4338CA',
          800: '#3730A3',
          900: '#0F172A',
        },
        surface: {
          canvas: 'var(--mp-bg)',
          sidebar: 'var(--mp-sidebar)',
          card: 'var(--mp-card)',
          elevated: 'var(--mp-elevated)',
          muted: 'var(--mp-muted-surface)',
          border: 'var(--mp-border)',
        },
      },
    },
  },
  plugins: [],
};
