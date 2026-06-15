/** @type {import('tailwindcss').Config} */
module.exports = {
  content: {
    relative: true,
    files: ['./apps/web/src/**/*.{html,ts}'],
  },
  theme: {
    extend: {
      colors: {
        tf: {
          ink: 'var(--tf-color-ink)',
          muted: 'var(--tf-color-muted)',
          surface: 'var(--tf-color-surface)',
          border: 'var(--tf-color-border)',
          primary: 'var(--tf-color-primary)',
          secondary: 'var(--tf-color-secondary)',
          success: 'var(--tf-color-success)',
          warning: 'var(--tf-color-warning)',
          danger: 'var(--tf-color-danger)',
        },
      },
      spacing: {
        'tf-xs': 'var(--tf-space-xs)',
        'tf-sm': 'var(--tf-space-sm)',
        'tf-md': 'var(--tf-space-md)',
        'tf-lg': 'var(--tf-space-lg)',
        'tf-xl': 'var(--tf-space-xl)',
      },
      borderRadius: {
        'tf-sm': 'var(--tf-radius-sm)',
        'tf-md': 'var(--tf-radius-md)',
        'tf-lg': 'var(--tf-radius-lg)',
      },
      boxShadow: {
        tf: '0 2rem 6rem rgb(24 33 27 / 0.14)',
        'tf-soft': '0 1rem 3rem rgb(24 33 27 / 0.10)',
      },
      fontFamily: {
        display: ['Georgia', 'Times New Roman', 'serif'],
        sans: ['Trebuchet MS', 'Verdana', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
