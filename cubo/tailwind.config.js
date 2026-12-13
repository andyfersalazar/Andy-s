/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 950: '#07080A', 900: '#0B0C10', 850: '#101217', 800: '#15181F', 700: '#1D212A', 600: '#2A2F3A', 500: '#3A404D' },
        fog: { 50: '#F5F6F8', 100: '#E6E8EC', 200: '#C9CDD6', 300: '#A3A9B6', 400: '#7D8494', 500: '#5D6372' },
        volt: { DEFAULT: '#D4FF3A', 600: '#B8E61F', 900: '#2A3305' },
        cube: { w: '#F4F4F0', r: '#EE3B3B', g: '#22B35E', y: '#FFD60A', o: '#FF8B1F', b: '#2F6BFF' },
      },
      fontFamily: {
        display: ['"Space Grotesk Variable"', 'Inter Variable', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: { '4xl': '28px' },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.05) inset, 0 20px 40px -24px rgba(0,0,0,0.8)',
        glow: '0 0 0 1px rgba(212,255,58,0.35), 0 12px 36px -10px rgba(212,255,58,0.45)',
      },
    },
  },
  plugins: [],
}
