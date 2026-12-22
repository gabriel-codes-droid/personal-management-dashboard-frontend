import { useId } from 'react';
import { useTheme } from './theme';

/** Sun that is eclipsed into a moon. The shape change lives in styles.css. */
export default function ThemeToggle() {
    const { theme, toggle } = useTheme();
    const mask = 'moon' + useId().replace(/\W/g, '');
    return (
        <button
            type="button"
            className="theme-btn"
            data-track="theme_toggle"
            onClick={toggle}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
            <svg className="sun-moon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <mask id={mask}>
                    <rect width="24" height="24" fill="#fff" />
                    <circle className="bite" cx="17" cy="8" r="7" fill="#000" />
                </mask>
                <circle className="disc" cx="12" cy="12" r="8" fill="currentColor" mask={`url(#${mask})`} />
                <g className="rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    {[0, 45, 90, 135, 180, 225, 270, 315].map(a => <path key={a} d="M12 1.5v2" transform={`rotate(${a} 12 12)`} />)}
                </g>
            </svg>
        </button>
    );
}
