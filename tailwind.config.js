/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm furniture palette — oak, walnut, linen, leather
        oak: {
          50: '#FBF8F4',
          100: '#F5EDE3',
          200: '#E8D5C0',
          300: '#D4B896',
          400: '#B8956A',
          500: '#9A7B4F',
          600: '#7D6340',
          700: '#5C4033',
          800: '#3E2C24',
          900: '#2A1E19',
        },
        linen: {
          50: '#FDFCFA',
          100: '#F7F3EE',
          200: '#EFE8DF',
          300: '#E0D4C5',
        },
        walnut: {
          500: '#6B4423',
          600: '#5C4033',
          700: '#4A3428',
          800: '#3D2B22',
        },
        brand: {
          // Soft rose accent from original logo — used sparingly
          500: '#C45B7A',
          600: '#A84866',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -6px rgba(42, 30, 25, 0.1)',
        lift: '0 12px 40px -12px rgba(42, 30, 25, 0.15)',
        card: '0 2px 16px -4px rgba(42, 30, 25, 0.08)',
      },
      letterSpacing: {
        tightest: '-0.03em',
      },
    },
  },
  plugins: [],
}
