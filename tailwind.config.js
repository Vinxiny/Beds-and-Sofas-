/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Architectural Mediterranean furniture palette — warm gallery paper, espresso oak, travertine, bronze
        oak: {
          50: '#F8F6F2',
          100: '#EFECE6',
          200: '#E2DDD4',
          300: '#CEC6B8',
          400: '#A69884',
          500: '#7D6E5C',
          600: '#625444',
          700: '#42352B',
          800: '#2C221E',
          900: '#1B1512',
        },
        linen: {
          50: '#FFFFFF',
          100: '#FAF8F5',
          200: '#F3EFEA',
          300: '#E6DFD6',
        },
        walnut: {
          500: '#8C6239',
          600: '#6E4B2A',
          700: '#4A3428',
          800: '#2C221E',
        },
        brand: {
          500: '#8C6239',
          600: '#6E4B2A',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 16px -4px rgba(27, 21, 18, 0.06)',
        lift: '0 14px 36px -12px rgba(27, 21, 18, 0.12)',
        card: '0 1px 3px rgba(27, 21, 18, 0.04)',
      },
      letterSpacing: {
        tightest: '-0.025em',
      },
    },
  },
  plugins: [],
}
