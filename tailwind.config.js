/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'bg-base':    '#0A0D08',
        'bg-surface': '#141810',
        'bg-raised':  '#1C2117',
        'border-dark':'#2A3122',
        'text-primary': '#EFFAE0',
        'text-label':   '#C4CDB6',
        'text-faint':   '#6E7860',
        lime:   '#C6F135',
        cyan:   '#22E3DA',
        danger: '#FF3B3B',
        gold:   '#E8C547',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        sans:    ['Inter', 'sans-serif'],
      },
      fontVariantNumeric: ['tabular-nums'],
      boxShadow: {
        'lime-glow':   '0 0 40px 8px rgba(198, 241, 53, 0.18)',
        'danger-glow': '0 0 40px 8px rgba(255, 59, 59, 0.25)',
        'cyan-glow':   '0 0 20px 4px rgba(34, 227, 218, 0.15)',
      },
      animation: {
        'fade-in':       'fadeIn 0.25s ease-out',
        'slide-up':      'slideUp 0.3s ease-out',
        'ring-spin':     'spin 1.4s linear infinite',
        'pulse-subtle':  'pulseSubtle 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.6' },
        },
      },
      borderRadius: {
        'xl':  '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
    },
  },
  plugins: [],
}
