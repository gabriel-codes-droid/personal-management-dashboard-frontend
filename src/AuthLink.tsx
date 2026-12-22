import { Link, useNavigate, type LinkProps } from 'react-router-dom';
import { wipe } from './wipe';

/** A link to the log in or sign up page that changes page behind the logo bars. */
export default function AuthLink({ to, ...props }: Omit<LinkProps, 'to'> & { to: '/login' | '/signup' }) {
    const navigate = useNavigate();
    return (
        <Link {...props} to={to} onClick={e => {
            // Leave "open in new tab" and similar to the browser.
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            void wipe(() => navigate(to), {
                ready: () => !!document.querySelector(`.auth-shell[data-path="${to}"], .app`),
            });
        }} />
    );
}
