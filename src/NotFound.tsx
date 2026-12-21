import { Link } from 'react-router-dom';
import SiteChrome from './SiteChrome';

export default function NotFound() {
    return (
        <SiteChrome>
            <div className="wrap"><div className="prose">
                <h1>Page not found</h1>
                <p style={{ marginTop: 12 }}>There is nothing at this address. It may have moved, or the link has a typo.</p>
                <Link to="/" className="btn primary">Go home</Link>
            </div></div>
        </SiteChrome>
    );
}
