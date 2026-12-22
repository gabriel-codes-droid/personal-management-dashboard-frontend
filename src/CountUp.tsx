import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from './motion';

/** Rolls a number from its previous value to the new one, starting at zero. */
export default function CountUp({ value, format = n => String(Math.round(n)) }: { value: number; format?: (n: number) => string }) {
    const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
    const current = useRef(shown);

    useEffect(() => {
        const from = current.current;
        if (from === value) return;
        let frame = 0;
        let began = 0;
        const step = (now: number) => {
            began ||= now;
            const p = prefersReducedMotion() ? 1 : Math.min(1, (now - began) / 800);
            current.current = p === 1 ? value : from + (value - from) * (1 - (1 - p) ** 4);
            setShown(current.current);
            if (p < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [value]);

    return <>{format(shown)}</>;
}
