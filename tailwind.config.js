/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Inter"',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          '-apple-system',
          'BlinkMacSystemFont',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace',
        ],
        traditional: ['"PMingLiU"', '"MingLiU"', '"Microsoft JhengHei"', 'sans-serif'],
      },
      colors: {
        canvas: 'rgb(var(--color-canvas) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        'surface-muted': 'rgb(var(--color-surface-muted) / <alpha-value>)',
        'surface-elevated': 'rgb(var(--color-surface-elevated) / <alpha-value>)',
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        'ink-muted': 'rgb(var(--color-ink-muted) / <alpha-value>)',
        'ink-subtle': 'rgb(var(--color-ink-subtle) / <alpha-value>)',
        accent: {
          DEFAULT: 'rgb(var(--color-accent) / <alpha-value>)',
          soft: 'rgb(var(--color-accent-soft) / <alpha-value>)',
          ink: 'rgb(var(--color-accent-ink) / <alpha-value>)',
        },
        banana: {
          DEFAULT: 'rgb(var(--color-banana) / <alpha-value>)',
          soft: 'rgb(var(--color-banana-soft) / <alpha-value>)',
          ink: 'rgb(var(--color-banana-ink) / <alpha-value>)',
        },
        cta: {
          DEFAULT: 'rgb(var(--color-cta) / <alpha-value>)',
          ink: 'rgb(var(--color-cta-ink) / <alpha-value>)',
        },
      },
      boxShadow: {
        gallery: 'var(--shadow-gallery)',
        'gallery-hover': 'var(--shadow-gallery-hover)',
        float: 'var(--shadow-float)',
        panel: 'var(--shadow-panel)',
      },
      borderRadius: {
        '2.5xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
