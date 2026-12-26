import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#eef4f1',
          100: '#d7e5de',
          200: '#b1cbbe',
          300: '#7ea994',
          400: '#4e836b',
          500: '#2b674f',
          600: '#1c513d',
          700: '#144435',
          800: '#0f3f31',
          900: '#0d3b2e',
          950: '#08271e',
        },
        cream: {
          50: '#fcfcf9',
          100: '#f7f6f0',
          200: '#eceae1',
          300: '#dedcd2',
        },
        amberx: {
          300: '#f9d46d',
          400: '#f6c33c',
          500: '#f4b928',
          600: '#df9f12',
        },
        fresh: {
          50: '#eaf8f0',
          500: '#219653',
          600: '#1a7d44',
        },
        brick: {
          50: '#fdf0ee',
          500: '#c94a38',
          600: '#ab3b2b',
        },
        ink: {
          DEFAULT: '#18241e',
          muted: '#5e6b64',
          subtle: '#8a948e',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        ticket: '0 2px 10px 0 rgba(13, 59, 46, 0.04)',
        'ticket-hover': '0 10px 24px -4px rgba(13, 59, 46, 0.10)',
      },
    },
  },
  plugins: [],
};

export default config;
