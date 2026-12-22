import { createContext, useContext, useState, useEffect } from 'react';
import { prefersReducedMotion } from './motion';

type Theme = 'dark' | 'light';

interface ThemeContextType {
    theme: Theme;
    toggle: () => void;
    setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

const STORAGE_KEY = 'pmd_theme';

// index.html applies the same rule before first paint, so there is no flash.
const initialTheme = (): Theme => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const SUN = '<circle cx="12" cy="12" r="5"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>';
const MOON = '<path d="M20.5 14.5A9 9 0 0 1 9.5 3.5a9 9 0 1 0 11 11Z"/>';

let curtainMoving = false;

/** Drops a curtain in the new theme's colour, swaps the theme behind it, then lifts it. */
async function dropCurtain(next: Theme, apply: () => void) {
    curtainMoving = true;
    const curtain = document.createElement('div');
    curtain.className = `theme-curtain ${next}`;
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = `<svg viewBox="0 0 24 24">${next === 'dark' ? MOON : SUN}</svg>`;
    document.body.appendChild(curtain);
    const move = (from: string, to: string, easing: string) =>
        curtain.animate({ transform: [from, to] }, { duration: 420, easing, fill: 'forwards' }).finished;
    try {
        await move('translateY(-100%)', 'none', 'cubic-bezier(0.5, 0, 0.2, 1)');
        apply();
        await new Promise(done => setTimeout(done, 120));
        await move('none', 'translateY(-100%)', 'cubic-bezier(0.7, 0, 0.4, 1)');
    } finally {
        curtain.remove();
        curtainMoving = false;
    }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [theme, applyTheme] = useState<Theme>(initialTheme);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);

    // Only an explicit choice is saved; otherwise we keep following the system.
    const setTheme = (next: Theme) => {
        if (curtainMoving) return;
        localStorage.setItem(STORAGE_KEY, next);
        if (next === theme) return;
        if (prefersReducedMotion()) applyTheme(next);
        else void dropCurtain(next, () => applyTheme(next));
    };

    const toggle = () => setTheme(theme === 'dark' ? 'light' : 'dark');

    return (
        <ThemeContext.Provider value={{ theme, toggle, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme(): ThemeContextType {
    const ctx = useContext(ThemeContext);
    if (!ctx) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return ctx;
}
