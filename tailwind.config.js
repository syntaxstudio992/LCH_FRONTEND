export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#090D16',
          900: '#0F172A',
          800: '#172033',
          700: '#1E293B',
          600: '#334155',
        },
        brand: {
          navy: '#0A2540',
          cyan: '#0284C7',
          sky: '#0EA5E9',
          azure: '#0369A1',
          teal: '#0E7490',
        },
        vertical: {
          hr: '#0284C7',
          it: '#0F172A',
          marketing: '#B45309',
          ecommerce: '#047857',
        },
        surface: {
          canvas: '#F8F9FB',
          card: '#FFFFFF',
          muted: '#F1F3F6',
          border: '#E2E5EB',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        elevated: '0 12px 32px -8px rgba(15, 23, 42, 0.08), 0 2px 6px -1px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};
