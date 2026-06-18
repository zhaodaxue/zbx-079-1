/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
        warning: {
          bg: '#FEF3C7',
          text: '#92400E',
          border: '#F59E0B',
        },
        urgent: {
          bg: '#FFEDD5',
          text: '#9A3412',
          border: '#F97316',
        },
        expired: {
          bg: '#FEE2E2',
          text: '#991B1B',
          border: '#EF4444',
        },
        normal: {
          bg: '#D1FAE5',
          text: '#065F46',
          border: '#10B981',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
