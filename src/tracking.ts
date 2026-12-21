// Google Analytics 4 (through Firebase). GA itself records page views, including
// in-app route changes; this file adds clicks and key actions on top.
//
// Never pass amounts, descriptions, meal names, emails or user ids to track().
import { getAnalytics, isSupported, logEvent, setAnalyticsCollectionEnabled, type Analytics } from 'firebase/analytics';
import { app } from './firebase';

const STORAGE_KEY = 'pmd_analytics';
export type AnalyticsChoice = 'granted' | 'denied' | null;

// European visitors must opt in before analytics cookies are set. Elsewhere
// analytics is on by default and can be switched off on the privacy page.
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
const optInRequired = /^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Asia\/(Nicosia|Famagusta))/.test(timeZone);

export const getChoice = (): AnalyticsChoice => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'granted' || saved === 'denied' ? saved : null;
};
export const analyticsAllowed = () => {
    const choice = getChoice();
    return choice ? choice === 'granted' : !optInRequired;
};
export const needsPrompt = () => optInRequired && getChoice() === null;

let analytics: Promise<Analytics | null> | null = null;

function start() {
    // Local development stays out of the reports unless you opt in with
    // localStorage.setItem('enable_analytics', '1')
    if (import.meta.env.DEV && !localStorage.getItem('enable_analytics')) return Promise.resolve(null);
    analytics ??= isSupported()
        .then(ok => (ok && app.options.measurementId ? getAnalytics(app) : null))
        .catch(() => null);
    return analytics;
}

export function track(name: string, params: Record<string, string> = {}) {
    if (!analyticsAllowed()) return;
    void start().then(a => a && logEvent(a, name, params));
}

export function setChoice(choice: 'granted' | 'denied') {
    localStorage.setItem(STORAGE_KEY, choice);
    if (choice === 'granted') void start().then(a => a && setAnalyticsCollectionEnabled(a, true));
    else if (analytics) void analytics.then(a => a && setAnalyticsCollectionEnabled(a, false));
}

/** Starts analytics and reports a `cta_click` for any element with data-track="name". */
export function initTracking() {
    if (analyticsAllowed()) void start();
    document.addEventListener('click', e => {
        const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-track]');
        if (el?.dataset.track) track('cta_click', { cta_name: el.dataset.track, page_path: window.location.pathname });
    }, { capture: true });
}
