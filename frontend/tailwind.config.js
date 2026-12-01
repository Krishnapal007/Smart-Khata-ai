/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Manrope"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Lora"', 'ui-serif', 'Georgia', 'serif'],
      },
      colors: {
        ink: {
          50: '#F6F6F8', 100: '#ECEDF3', 200: '#D6D8E4', 300: '#B2B6CC',
          400: '#8B90AF', 500: '#6A6F93', 600: '#535877', 700: '#40445E',
          800: '#2C2F42', 900: '#1B1D2B', 950: '#12131D',
        },
        brand: {
          50: '#EEF3F7', 100: '#DDE7EF', 200: '#C1D0DC', 300: '#9AAFC0',
          400: '#607B92', 500: '#17324D', 600: '#122A41', 700: '#0E2235',
          800: '#0B1B2B', 900: '#081521',
        },
        accent: { 50: '#FFF3EC', 100: '#FFE1D0', 200: '#FFC09E', 300: '#F99B68', 400: '#F47D3E', 500: '#ED6A25', 600: '#D95B1A', 700: '#B94912' },
        credit: { 50: '#ECFDF5', 100: '#D1FAE5', 500: '#10B981', 600: '#059669', 700: '#047857' },
        debit: { 50: '#FEF2F2', 100: '#FEE2E2', 500: '#EF4444', 600: '#DC2626', 700: '#B91C1C' },
        amber: { 50: '#FFFBEB', 100: '#FEF3C7', 500: '#F59E0B', 600: '#D97706' },
        paper: '#F8F5EE',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(27 29 43 / 0.05), 0 1px 6px -2px rgb(27 29 43 / 0.08)',
        pop: '0 8px 30px -8px rgb(27 29 43 / 0.25)',
      },
      borderRadius: { xl2: '1.1rem' },
    },
  },
  plugins: [],
};
