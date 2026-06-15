export const TF_THEME_TOKENS = {
  colors: {
    primary: '#1f6f4a',
    secondary: '#c66a3d',
    success: '#1f7a4d',
    warning: '#b7791f',
    danger: '#b42318',
  },
  spacing: {
    xs: '0.5rem',
    sm: '0.75rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
  },
  radius: {
    sm: '0.75rem',
    md: '1rem',
    lg: '1.5rem',
  },
} as const;

export type ThemeMode = 'light' | 'dark';
