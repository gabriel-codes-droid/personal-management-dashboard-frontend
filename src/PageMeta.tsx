import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://personal-management-dash-9b45a.web.app';
const HOME_TITLE = 'PMD: money, meals and daily plans in one dashboard';
const HOME_DESCRIPTION = 'Track income and expenses, log meals and calories, and plan your day in one personal dashboard that runs in your browser.';

// Public pages can appear in search. Everything else is noindex, here and in
// the X-Robots-Tag headers in firebase.json.
const PUBLIC: Record<string, { title: string; description: string }> = {
    '/': { title: HOME_TITLE, description: HOME_DESCRIPTION },
    '/signup': { title: 'Create your account | PMD', description: 'Create a PMD account to track your spending, meals and daily activities in one place.' },
    '/login': { title: 'Log in | PMD', description: 'Log in to your PMD dashboard.' },
    '/privacy': { title: 'Privacy | PMD', description: 'What PMD stores, how analytics works, and how to switch it off.' },
};
const PRIVATE: Record<string, string> = {
    '/finance': 'Finance', '/meals': 'Meals', '/activity': 'Activity', '/admin': 'Admin',
    '/notifications': 'Notifications', '/trash': 'Trash', '/settings': 'Settings',
    '/forgot-password': 'Reset password',
};

function upsert(selector: string, create: () => HTMLElement, attr: string, value: string | null) {
    let el = document.head.querySelector<HTMLElement>(selector);
    if (value === null) return el?.remove();
    if (!el) document.head.appendChild((el = create()));
    el.setAttribute(attr, value);
}
const meta = (name: string) => () => Object.assign(document.createElement('meta'), { name });
const link = (rel: string) => () => Object.assign(document.createElement('link'), { rel });

export default function PageMeta() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
        const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
        const page = PUBLIC[path];
        document.title = page?.title ?? `${PRIVATE[path] ?? 'Page not found'} | PMD`;
        upsert('meta[name="description"]', meta('description'), 'content', page?.description ?? HOME_DESCRIPTION);
        upsert('link[rel="canonical"]', link('canonical'), 'href', page ? SITE_URL + path : null);
        upsert('meta[name="robots"]', meta('robots'), 'content', page ? null : 'noindex');
    }, [pathname]);
    return null;
}
