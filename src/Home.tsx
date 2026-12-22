import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Circle, ArrowUpRight, ArrowDownRight, Check, Clock,
} from 'lucide-react';
import { iconFromKey } from './notificationIcons';
import { transactions as txApi, meals as mealApi, activities as actApi, Transaction, Meal, Activity, AppNotification } from './api';
import { useAuth } from './auth';
import CountUp from './CountUp';
import { notificationService } from './notificationService';
import {
    AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, BarChart, Bar, CartesianGrid
} from 'recharts';

const last7Days = (): string[] => {
    const days: string[] = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        days.push(d.toISOString().slice(0, 10));
    }
    return days;
};

const fmtShortDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short' });

const dayBucket = (date: string) => {
    const d = new Date(date);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

function Home() {
    const { user } = useAuth();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [meals, setMeals] = useState<Meal[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [loading, setLoading] = useState(true);
    const [notifications, setNotifications] = useState<AppNotification[]>([]);

    useEffect(() => {
        (async () => {
            try {
                const [txs, ms, acs] = await Promise.all([
                    txApi.list(), mealApi.list(), actApi.list()
                ]);
                setTransactions(txs);
                setMeals(ms);
                setActivities(acs);

                // Asked in the background: the dashboard must not wait for the
                // user to answer the browser's permission prompt.
                notificationService.requestPermission()
                    .then(() => notificationService.registerServiceWorker())
                    .catch(e => console.error('Notification setup failed', e));

                // Generate notifications using the service
                const financeNotifications = notificationService.generateFinanceNotifications(txs);
                const mealNotifications = notificationService.generateMealNotifications(ms);
                const activityNotifications = notificationService.generateActivityNotifications(acs);

                const generated = [...financeNotifications, ...mealNotifications, ...activityNotifications];

                // Only add new notifications that don't already exist
                const existingNotifications = notificationService.getNotifications();
                const newNotifications = generated.filter(newNotif =>
                    !existingNotifications.some(existing =>
                        existing.message === newNotif.message &&
                        existing.type === newNotif.type
                    )
                );

                if (newNotifications.length > 0) {
                    newNotifications.forEach(notif => notificationService.addNotification(notif, { silent: true }));
                }

                setNotifications(notificationService.getNotifications());
            } catch (e) {
                console.error('Dashboard load failed', e);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const totalBalance = transactions.reduce((s, t) => s + t.amount, 0);
    const totalIncome = transactions.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const totalExpense = transactions.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);
    const totalCals = meals.reduce((s, m) => s + Number(m.calories), 0);
    const doneActivities = activities.filter(a => a.done).length;

    const success = 'var(--success)';
    const warning = 'var(--warning)';
    const danger = 'var(--danger)';
    const finance = 'var(--c1)';
    const mealsColor = 'var(--meals)';

    const calLevel = totalCals <= 2000 ? { label: 'Healthy', color: success }
        : totalCals <= 2500 ? { label: 'Moderate', color: warning }
        : { label: 'High', color: danger };
    const finLevel = totalBalance > 500 ? { label: 'Healthy', color: success }
        : totalBalance > 100 ? { label: 'Low', color: warning }
        : totalBalance > 0 ? { label: 'Critical', color: warning }
        : { label: 'Danger', color: danger };
    const actLevel = activities.length === 0 ? { label: 'No activities', color: 'var(--text-3)' }
        : doneActivities === activities.length ? { label: 'All done', color: success }
        : (activities.length - doneActivities) <= 2 ? { label: 'Low load', color: success }
        : (activities.length - doneActivities) <= 4 ? { label: 'Moderate', color: warning }
        : { label: 'Heavy', color: danger };

    const days = last7Days();
    const balanceSeries = days.map(iso => {
        const cutoff = new Date(iso).setHours(23, 59, 59, 999);
        const sum = transactions
            .filter(t => new Date(t.createdAt).getTime() <= cutoff)
            .reduce((s, t) => s + t.amount, 0);
        return { day: fmtShortDay(iso), balance: sum };
    });
    const expenseSeries = days.map(iso => {
        const start = new Date(iso).setHours(0, 0, 0, 0);
        const sum = transactions
            .filter(t => t.amount < 0 && dayBucket(t.createdAt) === start)
            .reduce((s, t) => s + Math.abs(t.amount), 0);
        return { day: fmtShortDay(iso), expense: sum };
    });

    const categoryData = [
        { name: 'Income', value: totalIncome, color: 'var(--income)' },
        { name: 'Expense', value: totalExpense, color: 'var(--expense)' },
    ].filter(x => x.value > 0);

    const feed = [
        ...transactions.slice(0, 5).map(t => ({
        type: 'finance', icon: t.amount >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />,
            text: t.description || (t.amount >= 0 ? 'Income' : 'Expense'),
            meta: (t.amount >= 0 ? '+' : '-') + '$' + Math.abs(t.amount),
            color: t.amount >= 0 ? success : danger,
            ts: new Date(t.createdAt).getTime()
        })),
        ...meals.slice(0, 5).map(m => ({
            type: 'meals', icon: <Circle size={14} />, text: m.title, meta: m.calories + ' kcal', color: mealsColor, ts: new Date(m.createdAt).getTime()
        })),
        ...activities.slice(0, 5).map(a => ({
            type: 'activity', icon: a.done ? <Check size={14} /> : <Clock size={14} />,
            text: a.title, meta: a.done ? 'Done' : 'Pending', color: a.done ? success : warning, ts: new Date(a.createdAt).getTime()
        })),
    ].sort((a, b) => b.ts - a.ts).slice(0, 8);

    if (loading) {
        return (
            <div className="loading-screen" style={{ minHeight: 'auto', padding: 80 }}>
                <div className="spinner" />
                <div>Loading your dashboard...</div>
            </div>
        );
    }

    return (
        <div>
            <div className="section-title">Hello{user?.username ? `, ${user.username}` : ''}</div>
            <div className="section-sub">
                Here is where your money, meals and activities stand.
            </div>

            <div className="grid grid-kpi mb-md">
                <div className="kpi lead">
                    <div className="kpi-header">
                        <div className="kpi-label">Total Balance</div>
                        <span className={'trend-badge ' + (totalBalance >= 0 ? 'up' : 'down')}>
                            {totalBalance >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                            {finLevel.label}
                        </span>
                    </div>
                    <div className="kpi-value">
                        <CountUp value={totalBalance} format={n => `${n < 0 ? '-' : ''}$${Math.abs(n).toFixed(2)}`} />
                    </div>
                    <div className="kpi-trend">
                        {totalBalance >= 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                        {totalBalance >= 0 ? 'Healthy balance' : 'Balance needs attention'}
                    </div>
                    <div className="kpi-desc">Across all accounts</div>
                </div>

                <div className="kpi meals">
                    <div className="kpi-header">
                        <div className="kpi-label">Calories Today</div>
                        <span className={'trend-badge ' + (calLevel.label === 'Healthy' ? 'up' : 'down')}>
                            {calLevel.label === 'Healthy' ? <ArrowUpRight /> : <ArrowDownRight />}
                            {calLevel.label}
                        </span>
                    </div>
                    <div className="kpi-value"><CountUp value={totalCals} /></div>
                    <div className="kpi-trend">
                        {calLevel.label === 'Healthy' ? <ArrowUpRight /> : <ArrowDownRight />}
                        {meals.length} meal{meals.length === 1 ? '' : 's'} logged
                    </div>
                    <div className="kpi-desc">Calories consumed today</div>
                </div>

                <div className="kpi activity">
                    <div className="kpi-header">
                        <div className="kpi-label">Activities</div>
                        <span className={'trend-badge ' + (doneActivities === activities.length && activities.length > 0 ? 'up' : 'down')}>
                            {doneActivities === activities.length && activities.length > 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                            {actLevel.label}
                        </span>
                    </div>
                    <div className="kpi-value">{doneActivities}<span className="muted" style={{ fontSize: 16, fontWeight: 500 }}> / {activities.length}</span></div>
                    <div className="kpi-trend">
                        {doneActivities === activities.length && activities.length > 0 ? <ArrowUpRight /> : <ArrowDownRight />}
                        {activities.length - doneActivities} remaining
                    </div>
                    <div className="kpi-desc">Tasks completed today</div>
                </div>

                <div className="kpi accent">
                    <div className="kpi-header">
                        <div className="kpi-label">Income and expense</div>
                        <span className={'trend-badge ' + (totalIncome >= totalExpense ? 'up' : 'down')}>
                            {totalIncome >= totalExpense ? <ArrowUpRight /> : <ArrowDownRight />}
                            {totalIncome >= totalExpense ? 'Net positive' : 'Net negative'}
                        </span>
                    </div>
                    <div className="kpi-value pair">
                        <span style={{ color: success }}>+$<CountUp value={totalIncome} /></span>
                        <span style={{ color: danger }}>-$<CountUp value={totalExpense} /></span>
                    </div>
                    <div className="kpi-desc">Lifetime totals</div>
                </div>
            </div>

            <div className="grid grid-2-1 mb-md">
                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">Balance Trend</div>
                            <div className="card-sub">Cumulative balance over the last 7 days</div>
                        </div>
                        <span className="badge">7 days</span>
                    </div>
                    <div style={{ width: '100%', height: 240 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={balanceSeries}>
                                <defs>
                                    <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={finance} stopOpacity={0.28} />
                                        <stop offset="95%" stopColor={finance} stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid vertical={false} stroke="var(--grid)" />
                                <XAxis dataKey="day" stroke="var(--axis)" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                                <YAxis stroke="var(--axis)" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Area type="monotone" dataKey="balance" stroke={finance} strokeWidth={2} fill="url(#balGrad)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">Income vs Expense</div>
                            <div className="card-sub">Lifetime distribution</div>
                        </div>
                    </div>
                    <div style={{ width: '100%', height: 240 }}>
                        {categoryData.length === 0 ? (
                            <div className="empty"><div className="empty-icon"><Circle size={24} /></div>No transactions yet.</div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie isAnimationActive={false} data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3}>
                                        {categoryData.map((d, i) => <Cell key={i} fill={d.color} />)}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                    <div className="legend-row">
                        {categoryData.map(d => (
                            <span key={d.name}><span className="swatch" style={{ background: d.color }} />{d.name} ${d.value.toFixed(0)}</span>
                        ))}
                    </div>
                </div>
            </div>

            <div className="grid grid-2-1 mb-md">
                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">Daily Expenses</div>
                            <div className="card-sub">Spending per day (last 7 days)</div>
                        </div>
                    </div>
                    <div style={{ width: '100%', height: 220 }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={expenseSeries}>
                                <CartesianGrid vertical={false} stroke="var(--grid)" />
                                <XAxis dataKey="day" stroke="var(--axis)" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                                <YAxis stroke="var(--axis)" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
                                <Tooltip />
                                <Bar dataKey="expense" fill="var(--expense)" radius={[4, 4, 0, 0]} maxBarSize={36} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="card">
                    <div className="card-header">
                        <div>
                            <div className="card-title">Health Insights</div>
                            <div className="card-sub">Auto-generated alerts</div>
                        </div>
                        <Link to="/notifications" className="btn ghost sm" data-track="home_view_notifications">View all</Link>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {notifications.length === 0 && <div className="empty">No alerts yet. They appear as you log things.</div>}
                        {notifications.slice(0, 4).map((n, i) => (
                            <div key={i} className={'notif ' + n.type}>
                                <div className="notif-icon">{iconFromKey(n.icon)}</div>
                                <div>
                                    <div className="notif-msg">{n.message}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <div>
                        <div className="card-title">Recent Activity</div>
                        <div className="card-sub">Latest items across all modules</div>
                    </div>
                </div>
                {feed.length === 0 ? (
                    <div className="empty"><div className="empty-icon"><Circle size={24} /></div>Nothing yet. Add a transaction, meal, or activity to get started.</div>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th style={{ width: 40 }}></th>
                                <th>Item</th>
                                <th>Module</th>
                                <th>Detail</th>
                                <th>When</th>
                            </tr>
                        </thead>
                        <tbody>
                            {feed.map((f, i) => (
                                <tr key={i}>
                                    <td style={{ color: f.color, fontWeight: 700, fontSize: 16 }}>{f.icon}</td>
                                    <td style={{ color: 'var(--text-0)', fontWeight: 500 }}>{f.text || '-'}</td>
                                    <td>
                                        <span className={'badge ' + f.type}>{f.type}</span>
                                    </td>
                                    <td className="muted">{f.meta}</td>
                                    <td className="muted">
                                        {new Date(f.ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}

export default Home;
