/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F5F6F8',
        ink: {
          DEFAULT: '#1A1A1A',
          soft: '#2A2A2A',
          muted: '#6B7280',
        },
        brand: {
          charcoal: '#20272F',
          leaf: '#22B25E',
        },
        mint: {
          50: '#EAFBF2',
          100: '#D1F5E2',
          500: '#2ECC71',
          600: '#27AE60',
          700: '#1E8449',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,24,40,0.04), 0 8px 24px rgba(16,24,40,0.06)',
        float: '0 12px 32px rgba(0,0,0,0.28)',
      },
    },
  },
  plugins: [],
};
