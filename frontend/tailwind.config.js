/** @type {import('tailwindcss').Config} */
import animate from 'tailwindcss-animate'

export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        aurora: {
          cream: '#FAF8F4',
          mist: '#F4F1FA',
          lavender: '#EAE4F8',
          violet: '#6854C4',
          'violet-deep': '#4F3FA3',
          'violet-soft': '#F1EDFC',
          mint: '#2E8B6E',
          'mint-soft': '#E6F5EE',
          amber: '#B57618',
          'amber-soft': '#FDF3E1',
          rose: '#BD435E',
          'rose-soft': '#FBECEF',
          ink: '#171426',
          'ink-soft': '#3F3A54',
          'ink-muted': '#5D5673',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        xl: '1rem',
        '2xl': '1.25rem',
        '3xl': '1.65rem',
      },
      boxShadow: {
        aurora: '0 14px 40px -16px rgba(78, 62, 138, 0.14), 0 2px 10px -2px rgba(78, 62, 138, 0.05)',
        'aurora-lg': '0 24px 60px -20px rgba(78, 62, 138, 0.18), 0 4px 16px -4px rgba(78, 62, 138, 0.06)',
        'aurora-soft': '0 8px 24px -10px rgba(78, 62, 138, 0.10), 0 1px 4px rgba(78, 62, 138, 0.04)',
        'aurora-inset': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.85)',
      },
      keyframes: {
        'aurora-drift': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(18px, -14px, 0) scale(1.04)' },
        },
        'aurora-drift-alt': {
          '0%, 100%': { transform: 'translate3d(0, 0, 0) scale(1)' },
          '50%': { transform: 'translate3d(-16px, 12px, 0) scale(1.03)' },
        },
      },
      animation: {
        'aurora-drift': 'aurora-drift 18s ease-in-out infinite',
        'aurora-drift-alt': 'aurora-drift-alt 22s ease-in-out infinite',
      },
    },
  },
  plugins: [animate],
}
