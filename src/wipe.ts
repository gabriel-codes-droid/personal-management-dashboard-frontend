import { prefersReducedMotion } from './motion';

const EASE = 'cubic-bezier(0.65, 0, 0.2, 1)';
const COVER_MS = 460;
const STAGGER_MS = 70;
const READY_CAP_MS = 2500;

const wait = (ms: number) => new Promise<void>(done => setTimeout(done, ms));
let wiping = false;

/** Moves the three bars one after another. The timer covers background tabs, where animations stall. */
function sweep(bars: Element[], from: string, to: string) {
    const moves = bars.map((bar, i) => bar.animate(
        { transform: [from, to] },
        { duration: COVER_MS, delay: i * STAGGER_MS, easing: EASE, fill: 'both' },
    ).finished);
    return Promise.race([Promise.all(moves), wait(COVER_MS + bars.length * STAGGER_MS + 200)]);
}

interface WipeOptions {
    /** True once the new page is on screen; the bars wait for it before leaving. */
    ready: () => boolean;
    title?: string;
    text?: string;
}

/**
 * Raises the three logo bars over the page, runs `apply` behind them, then
 * sends them off the top. Resolves once `apply` has run, not when the bars are gone.
 */
export async function wipe(apply: () => void, { ready, title, text }: WipeOptions) {
    if (wiping || prefersReducedMotion()) return apply();
    wiping = true;

    const overlay = document.createElement('div');
    overlay.className = 'wipe';
    overlay.innerHTML = '<i></i><i></i><i></i><div class="wipe-note"><span class="bars"><b></b><b></b><b></b></span></div>';
    const note = overlay.lastElementChild as HTMLElement;
    if (title) {
        note.setAttribute('role', 'status');
        // textContent, because the title holds a username.
        note.append(Object.assign(document.createElement('strong'), { textContent: title }));
        if (text) note.append(Object.assign(document.createElement('span'), { textContent: text }));
    } else {
        overlay.setAttribute('aria-hidden', 'true');
    }
    const bars = [...overlay.querySelectorAll('i')];
    document.body.append(overlay);
    // Holds the new page's entrance animations until the bars leave.
    document.documentElement.classList.add('wiping');

    const leave = async () => {
        try {
            await wait(title ? 1100 : 120);
            const giveUp = Date.now() + READY_CAP_MS;
            while (!ready() && Date.now() < giveUp) await wait(40);
            overlay.classList.add('leaving');
            document.documentElement.classList.remove('wiping');
            await sweep(bars, 'none', 'translateY(-100%)');
        } finally {
            document.documentElement.classList.remove('wiping');
            overlay.remove();
            wiping = false;
        }
    };

    try {
        await sweep(bars, 'translateY(100%)', 'none');
    } finally {
        // Whatever happens to the animation, the page change itself must go through.
        try { apply(); } finally { void leave(); }
    }
}
