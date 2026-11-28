/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // nền tím than theo yêu cầu, các lớp bề mặt phẳng (không gradient)
        night: { 950: '#0f071d', 900: '#130923', 800: '#160b28', 700: '#1e1136', 600: '#281a45', 500: '#352558' },
        ink: { DEFAULT: '#f3eefb', muted: '#a597bf', faint: '#6f6290' },
        coral: { DEFAULT: '#ff5a36', 400: '#ff7556', 600: '#e94a27' },
        good: '#3fcf7a',
        warn: '#f2c23c',
        bad: '#ff4d5e',
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(.85)', opacity: 0 }, '100%': { transform: 'scale(1)', opacity: 1 } },
        rise: { '0%': { transform: 'translateY(6px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
        shake: { '0%,100%': { transform: 'translateX(0)' }, '25%,75%': { transform: 'translateX(-5px)' }, '50%': { transform: 'translateX(5px)' } },
        eq: { '0%,100%': { transform: 'scaleY(.3)' }, '50%': { transform: 'scaleY(1)' } },
      },
      animation: {
        pop: 'pop .25s ease-out both',
        rise: 'rise .25s ease-out both',
        shake: 'shake .35s ease-in-out',
        eq: 'eq .9s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
