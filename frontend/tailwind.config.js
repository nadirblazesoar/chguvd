// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
        serif: ['Georgia', 'serif'],
      },
      colors: {
        // Design System Semantic Tokens (EventSphere Swiss Modernism 2.0)
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
          hover: 'var(--card-hover)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          hover: 'var(--secondary-hover)',
          foreground: 'var(--secondary-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          foreground: 'var(--accent-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)',
          hover: 'var(--destructive-hover)',
        },
        success: {
          DEFAULT: 'var(--success)',
          foreground: 'var(--success-foreground)',
          hover: 'var(--success-hover)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          foreground: 'var(--warning-foreground)',
          hover: 'var(--warning-hover)',
        },
        available: 'var(--available)',
        reserved: 'var(--reserved)',
        'primary-ink': 'var(--primary-ink)',
        border: {
          DEFAULT: 'var(--border)',
          strong: 'var(--border-strong)',
          accent: 'var(--border-accent)',
        },
        input: 'var(--input)',
        ring: 'var(--ring)',

        // Backwards compatibility for existing dashboard & layout components
        bgDark: "var(--background)",
        accentBlue: "var(--primary)",
        glassWhite: "rgba(64, 61, 57, 0.05)",
      },
      borderRadius: {
        'xs': 'var(--radius-xs, 4px)',
        'sm': 'var(--radius-sm, 6px)',
        'md': 'var(--radius-md, 10px)',
        'lg': 'var(--radius-lg, 16px)',
        'xl': 'var(--radius-xl, 24px)',
        '2xl': 'var(--radius-2xl, 32px)',
      },
      boxShadow: {
        'sm': '0 1px 3px rgba(37, 36, 34, 0.08)',
        'md': '0 4px 16px -2px rgba(37, 36, 34, 0.1)',
        'lg': '0 10px 28px -4px rgba(37, 36, 34, 0.12)',
        'xl': '0 20px 48px -8px rgba(37, 36, 34, 0.16)',
        'card': '0 4px 20px -2px rgba(37, 36, 34, 0.1), 0 0 0 1px rgba(64, 61, 57, 0.06)',
        'card-hover': '0 12px 32px -4px rgba(37, 36, 34, 0.16), 0 0 0 1px rgba(235, 94, 40, 0.25)',
        'glow-primary': '0 0 24px -2px rgba(235, 94, 40, 0.2)',
        'glow-accent': '0 0 24px -2px rgba(235, 94, 40, 0.2)',
        'glow-blue': '0 0 20px rgba(64, 61, 57, 0.08)',
        'glow-green': '0 0 20px rgba(82, 107, 58, 0.12)',
        'glow-red': '0 0 20px rgba(155, 61, 50, 0.12)',
      },
      transitionDuration: {
        'micro': '150ms',
        'quick': '200ms',
        'normal': '300ms',
        'smooth': '500ms',
      },
      backgroundColor: {
        'surface-1': '#FFFCF2',
        'surface-2': '#F2EEE5',
        'surface-3': '#E8E1D5',
      },
      keyframes: {
        'spin-smooth': {
          'from': { transform: 'rotate(0deg)' },
          'to': { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'spin-smooth': 'spin-smooth 1.2s linear infinite',
      },
    },
  },
  plugins: [],
}
