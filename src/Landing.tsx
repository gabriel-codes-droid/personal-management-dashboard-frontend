import { useEffect } from 'react';
import { CookingPot, PencilLine, Plus, ScanBarcode, Search } from 'lucide-react';
import AuthLink from './AuthLink';
import SiteChrome from './SiteChrome';
import DayScene from './DayScene';

function Shot({ name, alt, width, height }: { name: string; alt: string; width: number; height: number }) {
    // The hidden theme variant is display:none, so lazy loading skips it.
    const common = { alt, width, height, loading: 'lazy' as const };
    return (
        <>
            <img {...common} className="shot-light" src={`/shots/${name}-light.webp`} />
            <img {...common} className="shot-dark" src={`/shots/${name}-dark.webp`} />
        </>
    );
}

const WAYS = [
    { icon: Search, title: 'Search', text: 'Look up a food and pull its calories and macros from Open Food Facts.' },
    { icon: ScanBarcode, title: 'Scan', text: 'Point your camera at a barcode, or type the number in.' },
    { icon: PencilLine, title: 'Type it in', text: 'Enter a name and calories. Protein, carbs and fat are optional.' },
    { icon: CookingPot, title: 'Build a dish', text: 'Add ingredients one by one and save the total as a meal.' },
];

const QUESTIONS = [
    { q: 'Do I need to install anything?', a: 'No. PMD runs in your browser on a phone, tablet or computer.' },
    { q: 'Where is my data kept?', a: 'In a Google Firebase database, tied to your account. Log in on another device and it is there too.' },
    { q: 'What if I delete something by mistake?', a: 'Transactions, meals and activities go to Trash first. You can restore them until you delete them for good.' },
    { q: 'Where do the nutrition figures come from?', a: 'From Open Food Facts, a public food database. You can also type in your own numbers.' },
];

export default function Landing() {
    // Arriving at /#section from another page: the target exists only after render.
    useEffect(() => {
        const id = window.location.hash.slice(1);
        if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    }, []);

    return (
        <SiteChrome>
            <section className="wrap hero">
                <h1>Watch your day add up</h1>
                <div className="hero-side">
                    <p>Log what you spend, eat and get done. PMD keeps all three on one dashboard. Drag the time below to try a sample day.</p>
                    <div className="cta">
                        <AuthLink to="/signup" className="btn primary lg" data-track="hero_signup">Create account</AuthLink>
                        <AuthLink to="/login" className="btn ghost lg" data-track="hero_login">Log in</AuthLink>
                    </div>
                </div>
                <DayScene />
            </section>

            <section className="wrap band" id="modules">
                <h2>Three things worth keeping an eye on</h2>
                <div className="modules">
                    <article className="module finance reveal">
                        <div>
                            <h3>Money</h3>
                            <p>Log income and expenses by category, compare months, and put money towards savings goals with a deadline.</p>
                        </div>
                        <Shot name="finance" width={1000} height={1100} alt="Finance page with balance, income and expense totals and charts" />
                    </article>
                    <article className="module reveal">
                        <div>
                            <h3>Meals</h3>
                            <p>Calories against a daily target, with protein, carbs and fat alongside.</p>
                        </div>
                        <Shot name="meals" width={1000} height={520} alt="Meal page with calorie and macro totals" />
                    </article>
                    <article className="module reveal">
                        <div>
                            <h3>Your day</h3>
                            <p>Schedule activities, see what is live right now, and run a countdown.</p>
                        </div>
                        <Shot name="activity" width={1000} height={520} alt="Activity board with upcoming, in progress and completed columns" />
                    </article>
                </div>
            </section>

            <section className="band logging" id="meals">
                <div className="wrap">
                    <div>
                        <h2>Four ways to log a meal</h2>
                        <p className="lede">Use whichever is quickest for what is on your plate.</p>
                    </div>
                    <div className="ways">
                        {WAYS.map(({ icon: Icon, title, text }) => (
                            <div key={title}>
                                <Icon size={26} strokeWidth={1.75} />
                                <h3>{title}</h3>
                                <p>{text}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <section className="wrap band" id="questions">
                <h2>Questions</h2>
                <div className="faq">
                    {QUESTIONS.map(({ q, a }) => (
                        <details key={q}>
                            <summary>{q}<Plus size={20} aria-hidden="true" /></summary>
                            <p>{a}</p>
                        </details>
                    ))}
                </div>
            </section>

            <section className="wrap closing">
                <div className="reveal">
                    <h2>Start with today's spending and lunch</h2>
                    <AuthLink to="/signup" className="btn lg" data-track="closing_signup">Create account</AuthLink>
                </div>
            </section>
        </SiteChrome>
    );
}
