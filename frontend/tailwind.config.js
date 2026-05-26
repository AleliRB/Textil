/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // Warm editorial surfaces
        surface: {
          50:  '#FFFFFF',
          100: '#FDFCFA',
          200: '#FAFAF7',
          300: '#F5F0EB',
          400: '#EDE8E1',
          500: '#E8E4DF',
          600: '#D4CFC8',
          700: '#B8B2A9',
          800: '#9A9389',
          900: '#7D766C',
        },
        // Text hierarchy
        ink: {
          50:  '#F5F5F5',
          100: '#E0E0E0',
          200: '#BDBDBD',
          300: '#9E9E9E',
          400: '#8A8A8A',
          500: '#6B6B6B',
          600: '#545454',
          700: '#3D3D3D',
          800: '#2A2A2A',
          900: '#1A1A1A',
          950: '#0F0F0F',
        },
        // Warm orange accent — used SUBTLY
        accent: {
          50:  '#FDF6F0',
          100: '#FAEEE3',
          200: '#F5E6DA',
          300: '#E8C9AE',
          400: '#D9A87A',
          500: '#C8703A',
          600: '#B5612E',
          700: '#9A4F23',
          800: '#7D3E1A',
          900: '#603012',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'display': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'headline': ['2.5rem', { lineHeight: '1.15', letterSpacing: '-0.01em' }],
        'title': ['1.75rem', { lineHeight: '1.25', letterSpacing: '0' }],
        'subtitle': ['1.25rem', { lineHeight: '1.4', letterSpacing: '0.01em' }],
      },
      letterSpacing: {
        'editorial': '0.15em',
        'wide-label': '0.2em',
      },
      borderRadius: {
        'editorial': '6px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.04)',
        'card-hover': '0 8px 25px rgba(0,0,0,0.06)',
        'elevated': '0 12px 40px rgba(0,0,0,0.08)',
        'soft': '0 2px 8px rgba(0,0,0,0.03)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'underline-grow': {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.5s ease-out both',
        'fade-in-up': 'fade-in-up 0.6s ease-out both',
        'slide-up': 'slide-up 0.7s ease-out both',
        'scale-in': 'scale-in 0.4s ease-out both',
        'underline-grow': 'underline-grow 0.3s ease-out forwards',
      },
      transitionDuration: {
        '400': '400ms',
        '600': '600ms',
      },
      aspectRatio: {
        '3/4': '3 / 4',
        '4/5': '4 / 5',
      },
    },
  },
  plugins: [],
}
