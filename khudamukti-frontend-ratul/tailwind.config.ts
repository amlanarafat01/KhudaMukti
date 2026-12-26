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
        brand: {
          50: '#eafaf3',
          100: '#d0f3e3',
          200: '#a7e6cb',
          300: '#6fd3ab',
          400: '#2eba86',
          500: '#009f69',
          600: '#00875a',
          700: '#006e49',
          800: '#00573a',
          900: '#00452e',
        },
        surface: {
          bg: '#fafbfa',
          card: '#ffffff',
          border: '#e5e7eb',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(17, 24, 39, 0.04)',
        'card-hover': '0 4px 12px 0 rgba(17, 24, 39, 0.06)',
      },
    },
  },
  plugins: [],
};

export default config;
