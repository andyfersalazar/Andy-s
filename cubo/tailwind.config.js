/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // light theme: ink = surfaces (950 page → 900 cards), fog = text (50 strongest → 600 faint)
        ink: { 950: '#F3F5FA', 900: '#FFFFFF', 850: '#FAFBFD', 800: '#EEF1F6', 700: '#E3E7EF', 600: '#CDD3DE', 500: '#AEB6C4' },
        fog: { 50: '#0D1321', 100: '#1C2436', 200: '#343E55', 300: '#525C74', 400: '#6B758C', 500: '#8C95A8', 600: '#B4BBC8' },
        line: '#0D1321',
        volt: { DEFAULT: '#3D5AFE', 600: '#2F48E0', 900: '#E6EAFF' },
        cube: { w: '#F4F4F0', r: '#EE3B3B', g: '#22B35E', y: '#FFD60A', o: '#FF8B1F', b: '#2F6BFF' },
      },
      fontFamily: {
        display: ['"Space Grotesk Variable"', 'Inter Variable', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { '4xl': '28px' },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,0.04), 0 10px 28px -14px rgba(16,24,40,0.14)',
        lift: '0 2px 4px rgba(16,24,40,0.05), 0 18px 40px -16px rgba(16,24,40,0.22)',
        glow: '0 10px 28px -10px rgba(61,90,254,0.55)',
      },
    },
  },
  plugins: [],
}
