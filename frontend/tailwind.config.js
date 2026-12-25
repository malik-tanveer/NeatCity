/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#07111e',
          900: '#0b192c',
          800: '#10243d',
          700: '#1b3554',
          600: '#27486f',
        },
        civic: {
          50: '#f0f7ff',
          100: '#e0efff',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
        },
        surface: {
          DEFAULT: '#f6f8f7',
          card: '#ffffff',
          muted: '#eef2f0',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Manrope', 'DM Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(11, 25, 44, 0.04), 0 4px 16px rgba(11, 25, 44, 0.04)',
        elevated: '0 8px 30px rgba(11, 25, 44, 0.08)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.4s ease-out both',
      },
    },
  },
  plugins: [],
};
