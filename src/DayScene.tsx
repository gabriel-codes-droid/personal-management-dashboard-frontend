import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { useTheme } from './theme';
import { prefersReducedMotion } from './motion';

const START = 360; // 06:00, in minutes
const END = 1380; // 23:00
const SUNSET = 1140;

type Entry = { at: number; name: string; amount: number };

const TOWERS: { key: string; name: string; entries: Entry[]; value: (e: Entry) => string; total: (sum: number) => string }[] = [
    {
        key: 'money', name: 'Spent',
        entries: [
            { at: 460, name: 'Coffee', amount: 4.5 },
            { at: 510, name: 'Bus', amount: 2.75 },
            { at: 800, name: 'Groceries', amount: 38.4 },
            { at: 1130, name: 'Cinema', amount: 12 },
        ],
        value: e => `$${e.amount.toFixed(2)}`,
        total: sum => `$${sum.toFixed(2)}`,
    },
    {
        key: 'meals', name: 'Eaten',
        entries: [
            { at: 430, name: 'Oats', amount: 320 },
            { at: 765, name: 'Rice bowl', amount: 610 },
            { at: 970, name: 'Banana', amount: 105 },
            { at: 1180, name: 'Pasta', amount: 680 },
        ],
        value: e => `${e.amount} kcal`,
        total: sum => `${sum} kcal`,
    },
    {
        key: 'plans', name: 'Done',
        entries: [
            { at: 400, name: 'Run', amount: 1 },
            { at: 570, name: 'Team call', amount: 1 },
            { at: 870, name: 'Study', amount: 1 },
            { at: 1260, name: 'Plan tomorrow', amount: 1 },
        ],
        value: e => clock(e.at),
        total: sum => `${sum} of 4`,
    },
];

// Sky colour through the day: [minute, top, horizon].
const SKY: [number, number[], number[]][] = [
    [360, [243, 180, 138], [251, 227, 196]],
    [540, [169, 214, 230], [230, 243, 238]],
    [1000, [122, 192, 222], [226, 241, 230]],
    [1100, [232, 139, 90], [248, 210, 154]],
    [1185, [36, 72, 90], [201, 116, 90]],
    [1270, [11, 29, 36], [23, 65, 74]],
    [1380, [8, 20, 24], [16, 48, 47]],
];

const STARS = [[8, 18], [17, 42], [26, 12], [37, 30], [46, 9], [58, 24], [66, 45], [74, 14], [85, 34], [93, 20]];

const clock = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function skyAt(t: number) {
    const i = Math.max(1, SKY.findIndex(s => s[0] >= t));
    const [t0, topA, lowA] = SKY[i - 1];
    const [t1, topB, lowB] = SKY[i];
    const k = clamp01((t - t0) / (t1 - t0));
    const mix = (a: number[], b: number[]) => `rgb(${a.map((v, n) => Math.round(v + (b[n] - v) * k)).join(' ')})`;
    return `linear-gradient(${mix(topA, topB)}, ${mix(lowA, lowB)})`;
}

/** Position on an arc across the sky, for a progress of 0 to 1. */
const arc = (p: number) => ({ left: `${6 + p * 88}%`, top: `${88 - Math.sin(Math.PI * clamp01(p)) * 74}%` });

/** Landing hero: drag through a sample day and watch the three totals stack up. */
export default function DayScene() {
    const { theme } = useTheme();
    const restingTime = theme === 'dark' ? 1300 : 990;
    const [time, setTime] = useState(() => (prefersReducedMotion() ? restingTime : START));
    const [playing, setPlaying] = useState(false);
    const frame = useRef(0);
    const timeRef = useRef(time);

    const show = (t: number) => { timeRef.current = t; setTime(t); };
    const stop = () => { cancelAnimationFrame(frame.current); setPlaying(false); };

    const run = (from: number, to: number, ms: number) => {
        cancelAnimationFrame(frame.current);
        if (prefersReducedMotion()) { show(to); return; }
        setPlaying(true);
        let began = 0;
        const step = (now: number) => {
            began ||= now;
            const p = clamp01((now - began) / ms);
            const eased = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
            show(Math.round(from + (to - from) * eased));
            if (p < 1) frame.current = requestAnimationFrame(step);
            else setPlaying(false);
        };
        frame.current = requestAnimationFrame(step);
    };

    // Plays once on arrival. Switching theme then moves the scene to day or night.
    useEffect(() => {
        const first = timeRef.current === START;
        run(timeRef.current, restingTime, first ? 4200 : 1600);
        return () => cancelAnimationFrame(frame.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [restingTime]);

    const night = clamp01((time - 1120) / 120);
    const towers = TOWERS.map(t => {
        const logged = t.entries.filter(e => e.at <= time);
        return { ...t, logged, sum: t.total(logged.reduce((s, e) => s + e.amount, 0)) };
    });

    return (
        <div className="day" style={{ '--night': night } as React.CSSProperties}>
            <div className="day-sky" style={{ background: skyAt(time) }} aria-hidden="true">
                <div className="day-stars">
                    {STARS.map(([x, y]) => <i key={x} style={{ left: `${x}%`, top: `${y}%` }} />)}
                </div>
                <div className="day-sun" style={arc((time - START) / (SUNSET - START))} />
                <div className="day-moon" style={arc((time - SUNSET) / 420)} />
                <div className="day-towers">
                    {towers.map(t => (
                        <div key={t.key} className={`tower ${t.key}`}>
                            {t.logged.map(e => (
                                <div key={e.name} className="floor"><span>{e.name}</span><b>{t.value(e)}</b></div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
            <div className="day-ground">
                <dl className="day-totals">
                    {towers.map(t => <div key={t.key}><dt>{t.name}</dt><dd>{t.sum}</dd></div>)}
                </dl>
                <div className="day-controls">
                    <button
                        type="button"
                        className="day-play"
                        data-track="hero_day_play"
                        aria-label={playing ? 'Pause the day' : 'Play the day'}
                        onClick={() => {
                            if (playing) stop();
                            else { const from = time >= END ? START : time; run(from, END, (END - from) * 6); }
                        }}
                    >
                        {playing ? <Pause size={18} /> : <Play size={18} />}
                    </button>
                    <input
                        type="range"
                        min={START}
                        max={END}
                        step={5}
                        value={time}
                        aria-label="Time of day in the sample"
                        aria-valuetext={`${clock(time)}. ${towers.map(t => `${t.name} ${t.sum}`).join(', ')}`}
                        style={{ '--p': `${((time - START) / (END - START)) * 100}%` } as React.CSSProperties}
                        data-track="hero_day_scrub"
                        onChange={e => { stop(); show(Number(e.target.value)); }}
                    />
                    <output className="day-clock">{clock(time)}</output>
                </div>
            </div>
        </div>
    );
}
