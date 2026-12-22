import { Link, useLocation } from 'react-router-dom';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    const { pathname } = useLocation();
    return (
        <div className="auth-shell" data-path={pathname.replace(/\/+$/, '')}>
            <main className="auth-main">
                <div className="auth-top">
                    <Link to="/" className="brand" aria-label="PMD home"><Logo size={30} /> PMD</Link>
                    <ThemeToggle />
                </div>
                <div className="auth-card">{children}</div>
            </main>
            <aside className="auth-aside" aria-hidden="true">
                <p>Money, meals and plans, side by side.</p>
                <div>
                    <img className="shot-light" src="/shots/dashboard-light.webp" alt="" width={1440} height={900} loading="lazy" />
                    <img className="shot-dark" src="/shots/dashboard-dark.webp" alt="" width={1440} height={900} loading="lazy" />
                </div>
            </aside>
        </div>
    );
}
