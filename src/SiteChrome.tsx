import { Link } from 'react-router-dom';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';

/** Header and footer shared by the public pages. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
    return (
        <div className="site">
            <a className="skip-link" href="#content">Skip to content</a>
            <header className="site-nav">
                <div className="wrap">
                    <Link to="/" className="brand" aria-label="PMD home"><Logo size={32} /> PMD</Link>
                    <nav aria-label="Main">
                        <a href="/#modules">What it tracks</a>
                        <a href="/#meals">Meal logging</a>
                        <a href="/#questions">Questions</a>
                    </nav>
                    <div className="actions">
                        <ThemeToggle />
                        <Link to="/login" className="btn ghost login-link" data-track="nav_login">Log in</Link>
                        <Link to="/signup" className="btn primary" data-track="nav_signup">Create account</Link>
                    </div>
                </div>
            </header>
            <main id="content">{children}</main>
            <footer className="site-footer">
                <div className="wrap">
                    <span>PMD, Personal Management Dashboard</span>
                    <nav aria-label="Footer">
                        <Link to="/privacy">Privacy</Link>
                        <Link to="/login" data-track="footer_login">Log in</Link>
                    </nav>
                </div>
            </footer>
        </div>
    );
}
