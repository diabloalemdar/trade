/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      fontFamily: {
        sans   : ['"Barlow"', 'system-ui', 'sans-serif'],
        display: ['"Barlow Condensed"', 'sans-serif'],
        mono   : ['"Space Mono"', 'monospace']
      },
      colors: {
        surface: {
          0: '#06070D',   // deepest
          1: '#0B0D18',   // main bg
          2: '#101322',   // card bg
          3: '#161A2E',   // elevated card
          4: '#1E2440',   // border/divider
          5: '#263059'    // hover state
        },
        amber: {
          DEFAULT: '#F59E0B',
          dim    : '#B45309',
          glow   : '#FCD34D',
          muted  : '#F59E0B1A'
        },
        bull  : { DEFAULT: '#10B981', dim: '#059669', muted: '#10B9811A', text: '#34D399' },
        bear  : { DEFAULT: '#EF4444', dim: '#DC2626', muted: '#EF44441A', text: '#F87171' },
        ink   : { DEFAULT: '#E2E8F8', muted: '#8892AA', faint: '#3D4A6B' },
        cyan  : { DEFAULT: '#06B6D4', muted: '#06B6D41A' }
      },
      boxShadow: {
        amber   : '0 0 20px rgba(245,158,11,0.15)',
        bull    : '0 0 16px rgba(16,185,129,0.2)',
        bear    : '0 0 16px rgba(239,68,68,0.2)',
        card    : '0 4px 32px rgba(0,0,0,0.5)',
        inset   : 'inset 0 1px 0 rgba(255,255,255,0.04)'
      },
      backgroundImage: {
        'grid-pattern' : 'linear-gradient(rgba(30,36,64,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(30,36,64,0.4) 1px, transparent 1px)',
        'amber-radial' : 'radial-gradient(ellipse at 50% 0%, rgba(245,158,11,0.08) 0%, transparent 65%)',
        'bull-radial'  : 'radial-gradient(ellipse at 50% 100%, rgba(16,185,129,0.06) 0%, transparent 60%)'
      },
      backgroundSize: {
        'grid': '32px 32px'
      },
      animation: {
        'slide-up'   : 'slideUp 0.35s cubic-bezier(0.16,1,0.3,1) forwards',
        'fade-in'    : 'fadeIn 0.3s ease forwards',
        'pulse-dot'  : 'pulseDot 2s ease-in-out infinite',
        'shimmer'    : 'shimmer 1.5s ease-in-out infinite',
        'scan'       : 'scan 4s linear infinite'
      },
      keyframes: {
        slideUp  : { from: { opacity:0, transform:'translateY(14px)' }, to: { opacity:1, transform:'translateY(0)' } },
        fadeIn   : { from: { opacity:0 }, to: { opacity:1 } },
        pulseDot : { '0%,100%': { opacity:1, transform:'scale(1)' }, '50%': { opacity:0.4, transform:'scale(0.7)' } },
        shimmer  : { '0%,100%': { opacity:0.5 }, '50%': { opacity:1 } },
        scan     : { from: { backgroundPosition: '0 0' }, to: { backgroundPosition: '0 100%' } }
      }
    }
  },
  plugins: []
}
