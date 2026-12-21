import { Moon, Sun } from 'lucide-react';
import { useTheme } from './theme';

export default function ThemeToggle() {
    const { theme, toggle } = useTheme();
    return (
        <button type="button" className="theme-btn" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
    );
}
