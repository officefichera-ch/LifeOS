/** Every value points at a CSS variable in src/styles/tokens.css. Change a token there, not here. */
const c = (n) => `rgb(var(--${n}) / <alpha-value>)`
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: { sm: '560px', md: '768px', lg: '1024px', xl: '1280px' },
    colors: {
      transparent: 'transparent', current: 'currentColor',
      bg: c('bg'), side: c('bg-2'), surface: c('surface'), raised: c('raised'),
      line: 'rgb(var(--line) / calc(<alpha-value> * var(--line-a)))', subtle: 'var(--line-subtle)', active: 'var(--line-active)',
      cyan: c('cyan'), 'cyan-hover': c('cyan-hover'), 'cyan-muted': c('cyan-muted'),
      blue: c('blue'), violet: c('violet'), 'violet-soft': c('violet-soft'), 'violet-muted': c('violet-muted'), success: c('success'), warning: c('warning'), error: c('error'),
      ink: c('ink'), 'ink-2': c('ink-2'), 'ink-3': c('ink-3'),
    },
    fontFamily: { sans: 'var(--font-sans)', mono: 'var(--font-mono)' },
    fontSize: {
      xs: ['13px', '18px'], sm: ['14px', '20px'], base: ['16px', '24px'],
      lg: ['18px', '26px'], xl: ['22px', '28px'], '2xl': ['28px', '34px'], '3xl': ['36px', '42px'],
    },
    borderRadius: { none: '0', sm: '6px', md: '8px', control: '12px', card: '20px', panel: '24px', full: '9999px' },
    boxShadow: { card: 'var(--shadow-card)', hover: 'var(--shadow-hover)', glow: 'var(--glow-cyan)', float: 'var(--shadow-float)', none: 'none' },
    transitionDuration: { micro: '150ms', button: '180ms', card: '240ms', page: '300ms' },
    extend: {
      backgroundImage: { accent: 'var(--grad-accent)', button: 'var(--grad-button)', card: 'var(--grad-card)', 'nav-active': 'var(--grad-active)' }, transitionTimingFunction: { out: 'cubic-bezier(.2,.7,.2,1)' } },
  },
}
