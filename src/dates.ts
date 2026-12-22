/** Calendar day in the user's own time zone, as YYYY-MM-DD. */
export const localDay = (date: Date | string = new Date()): string => {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Local midnight at the start of a YYYY-MM-DD day. */
export const startOfDay = (day: string): Date => new Date(`${day}T00:00`);

export const isToday = (date: string): boolean => localDay(date) === localDay();

export const last7Days = (): string[] =>
    Array.from({ length: 7 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));
        return localDay(d);
    });

export const shortWeekday = (day: string): string =>
    startOfDay(day).toLocaleDateString(undefined, { weekday: 'short' });
