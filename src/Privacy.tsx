import { useState } from 'react';
import SiteChrome from './SiteChrome';
import { analyticsAllowed, setChoice } from './tracking';

export default function Privacy() {
    const [on, setOn] = useState(analyticsAllowed);
    const flip = () => { setChoice(on ? 'denied' : 'granted'); setOn(!on); };
    return (
        <SiteChrome>
            <article className="wrap"><div className="prose">
                <h1>Privacy</h1>

                <h2>What you give us</h2>
                <p>Your username, email address, optional profile picture, and the transactions, savings goals, meals and activities you enter. They are stored in Google Firebase and used to run your dashboard.</p>
                <p style={{ marginTop: 12 }}>The site's administrators can see your account details and your recent entries, so they can run the service and help with problems. Other users cannot.</p>

                <h2>Food lookups</h2>
                <p>When you search for a food or scan a barcode, your browser sends that search to Open Food Facts to get the nutrition data.</p>

                <h2>Analytics</h2>
                <p>We use Google Analytics to see which pages people visit and which buttons they use. It sets cookies and records things like:</p>
                <ul>
                    <li>pages visited, and roughly where and on what device</li>
                    <li>button clicks, sign-ups and log-ins</li>
                    <li>that an entry was added, and its type (for example "expense")</li>
                </ul>
                <p style={{ marginTop: 12 }}>We never send amounts, descriptions, meal names, your email address or your username to Google Analytics.</p>
                <p style={{ marginTop: 12 }} role="status">Analytics is currently <strong>{on ? 'on' : 'off'}</strong> in this browser.</p>
                <button className="btn" onClick={flip}>{on ? 'Turn analytics off' : 'Turn analytics on'}</button>
            </div></article>
        </SiteChrome>
    );
}
