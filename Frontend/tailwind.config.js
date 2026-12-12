/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Tokens de diseño centralizados en src/styles/tokens.css
        primary: { DEFAULT: v('primary'), strong: v('primary-strong'), fg: v('primary-fg') },
        secondary: v('secondary'),
        soft: v('soft'),
        accent: v('accent'),
        lavender: { DEFAULT: v('lavender'), light: v('lavender-light') },
        app: v('bg'),
        surface: { DEFAULT: v('surface'), muted: v('surface-muted') },
        ink: v('ink'),
        muted: v('muted'),
        line: { DEFAULT: v('line'), strong: v('line-strong') },
        success: { DEFAULT: v('success'), bg: v('success-bg') },
        warning: { DEFAULT: v('warning'), bg: v('warning-bg') },
        danger: { DEFAULT: v('danger'), bg: v('danger-bg') },
      },
      fontFamily: {
        sans: ['var(--font-family)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '12px',
        '2xl': '16px',
        '3xl': '20px',
        '4xl': '24px',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        soft: 'var(--shadow-soft)',
        button: 'var(--shadow-button)',
        ring: '0 0 0 1px rgb(var(--line))',
      },
      backgroundImage: {
        'grad-primary': 'linear-gradient(135deg, rgb(var(--secondary)) 0%, rgb(var(--primary)) 55%, rgb(var(--primary-strong)) 100%)',
        'grad-hero': 'var(--grad-hero)',
        'grad-sidebar': 'var(--grad-sidebar)',
        'grad-tile': 'var(--grad-tile)',
      },
      maxWidth: { content: '1440px' },
    },
  },
  plugins: [],
};
