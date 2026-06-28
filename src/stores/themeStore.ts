import { create } from 'zustand';

type Theme = 'dark' | 'light';

interface ThemeStore {
  theme: Theme;
  toggleTheme: () => void;
}

function applyTheme(theme: Theme) {
  if (theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

const initial: Theme = (localStorage.getItem('jchat-theme') as Theme) ?? 'dark';
applyTheme(initial);

export const useThemeStore = create<ThemeStore>((set, get) => ({
  theme: initial,
  toggleTheme: () => {
    const next: Theme = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('jchat-theme', next);
    applyTheme(next);
    set({ theme: next });
  },
}));
