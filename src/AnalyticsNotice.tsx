import { useState } from 'react';
import { Link } from 'react-router-dom';
import { needsPrompt, setChoice } from './tracking';

export default function AnalyticsNotice() {
    const [open, setOpen] = useState(needsPrompt);
    if (!open) return null;
    const choose = (choice: 'granted' | 'denied') => { setChoice(choice); setOpen(false); };
    return (
        <div className="notice" role="region" aria-label="Analytics choice">
            Can we use Google Analytics cookies to see which pages people use? Your entries are never included.{' '}
            <Link to="/privacy">Privacy</Link>
            <div className="row">
                <button className="btn sm" onClick={() => choose('granted')}>Allow</button>
                <button className="btn sm" onClick={() => choose('denied')}>Decline</button>
            </div>
        </div>
    );
}
