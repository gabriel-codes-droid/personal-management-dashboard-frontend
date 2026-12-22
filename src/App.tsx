import { lazy, Suspense, useEffect, useState, useCallback, useLayoutEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { ThemeProvider } from './theme';
import { AppNotification } from './api';
import {
  LayoutDashboard,
  DollarSign,
  Utensils,
  Activity as ActivityIcon,
  Bell,
  Trash2,
  Settings as SettingsIcon,
  Shield,
  DoorOpen,
  PanelLeft,
} from 'lucide-react';
import Logo from './Logo';
import ThemeToggle from './ThemeToggle';
import PageMeta from './PageMeta';
import AnalyticsNotice from './AnalyticsNotice';
import Landing from './Landing';
import './styles.css';

// Loaded on demand so the landing page does not ship charts and the scanner.
const Home = lazy(() => import('./Home'));
const Finance = lazy(() => import('./Finance'));
const Meals = lazy(() => import('./Meals'));
const Activity = lazy(() => import('./Activity'));
const Notifications = lazy(() => import('./Notifications'));
const Trash = lazy(() => import('./Trash'));
const Admin = lazy(() => import('./Admin'));
const Settings = lazy(() => import('./Settings'));
const Login = lazy(() => import('./Login'));
const Signup = lazy(() => import('./SignUp'));
const ForgotPassword = lazy(() => import('./ForgotPassword'));
const Privacy = lazy(() => import('./Privacy'));
const NotFound = lazy(() => import('./NotFound'));

const APP_PATHS = ['/', '/finance', '/meals', '/activity', '/notifications', '/trash', '/settings', '/admin'];
const isSmallScreen = () => window.matchMedia('(max-width: 860px)').matches;

function Loading() {
    return (
        <div className="loading-screen" role="status">
            <div className="spinner" />
            <div>Loading...</div>
        </div>
    );
}

function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
    const [notifications, setNotifications] = useState<AppNotification[]>(() =>
        JSON.parse(localStorage.getItem('notifications') || '[]')
    );

    useEffect(() => {
        const sync = () =>
            setNotifications(JSON.parse(localStorage.getItem('notifications') || '[]'));
        window.addEventListener('storage', sync);
        const i = setInterval(sync, 1500);
        return () => {
            window.removeEventListener('storage', sync);
            clearInterval(i);
        };
    }, []);

    const unread = notifications.filter(n => !n.read).length;
    const { user } = useAuth();

    // One highlight slides between links instead of each link lighting up.
    const { pathname } = useLocation();
    const asideRef = useRef<HTMLElement>(null);
    const [pill, setPill] = useState<{ top: number; height: number } | null>(null);
    useLayoutEffect(() => {
        const active = asideRef.current?.querySelector<HTMLElement>('.nav-link.active');
        setPill(open && active ? { top: active.offsetTop, height: active.offsetHeight } : null);
    }, [pathname, open, user?.role]);

    const link = (to: string, Icon: any, label: string, badge?: number) => (
        <NavLink to={to} end={to === '/'} onClick={onNavigate} data-track={`nav_${label.toLowerCase().replace(/\s+/g, '_')}`} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
            <Icon size={20} className="icon" />
            <span>{label}</span>
            {!!badge && <span className="badge">{badge}</span>}
        </NavLink>
    );

    return (
        <aside ref={asideRef} className={"sidebar" + (open ? "" : " collapsed") + (pill ? " has-pill" : "")}>
            {pill && <div className="nav-pill" aria-hidden="true" style={{ height: pill.height, transform: `translateY(${pill.top}px)` }} />}
            <div className="sidebar-brand">
                <Logo size={34} />
                <div className="name">
                    PMD
                    <span>Personal Management</span>
                </div>
            </div>

            <div className="sidebar-label">Overview</div>
            {link('/', LayoutDashboard, 'Dashboard')}

            <div className="sidebar-label">Modules</div>
            {link('/finance', DollarSign, 'Finance')}
            {link('/meals', Utensils, 'Meals')}
            {link('/activity', ActivityIcon, 'Activity')}

            {user?.role === 'admin' && (
                <>
                    <div className="sidebar-label">Admin</div>
                    {link('/admin', Shield, 'Admin Panel')}
                </>
            )}

            <div className="sidebar-label">System</div>
            {link('/notifications', Bell, 'Notifications', unread)}
            {link('/trash', Trash2, 'Trash')}
            {link('/settings', SettingsIcon, 'Settings')}

            <div className="sidebar-footer">Saved to your account</div>
        </aside>
    );
}

function Topbar({ sidebarOpen, onToggleSidebar }: { sidebarOpen: boolean; onToggleSidebar: () => void }) {
    const location = useLocation();
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);

    const titles: Record<string, string> = {
        '/': 'Dashboard',
        '/finance': 'Finance',
        '/meals': 'Meals',
        '/activity': 'Activity',
        '/admin': 'Admin',
        '/notifications': 'Notifications',
        '/trash': 'Trash',
        '/settings': 'Settings',
    };

    const today = new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
    });

    const onLogout = () => {
        logout();
        navigate('/login', { replace: true });
    };

    const initial = user?.username?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || '?';

    return (
        <header className="topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                    className="sidebar-toggle"
                    onClick={onToggleSidebar}
                    aria-label="Toggle sidebar" aria-expanded={sidebarOpen}
                    title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
                >
                    <PanelLeft size={18} />
                </button>
                <h1>{titles[location.pathname] || 'PMD'}</h1>
            </div>
            <div className="topbar-meta">
                <span className="topbar-date">{today}</span>
                <ThemeToggle />
                <div style={{ position: 'relative' }}>
                    <button className="avatar" onClick={() => setMenuOpen(o => !o)} aria-label="Account menu" aria-expanded={menuOpen}>
                        {user?.profileImage ? (
                            <img src={user.profileImage} alt="" />
                        ) : (
                            initial
                        )}
                    </button>
                    {menuOpen && (
                        <>
                            <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 50 }} />
                            <div className="menu">
                                <div className="menu-head">
                                    <strong>
                                        {user?.username || 'User'}
                                        {user?.role === 'admin' && <span className="admin-badge"><Shield size={11} className="inline mr-1" /> Admin</span>}
                                    </strong>
                                    <span className="email">{user?.email}</span>
                                </div>
                                <button className="btn ghost" onClick={onLogout} style={{ width: '100%', justifyContent: 'flex-start' }}>
                                    <DoorOpen size={14} className="inline mr-1" /> Sign out
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}

function ProtectedShell() {
    const { user, loading } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(() => !isSmallScreen());

    const toggleSidebar = useCallback(() => setSidebarOpen(o => !o), []);
    const closeOnMobile = useCallback(() => { if (isSmallScreen()) setSidebarOpen(false); }, []);

    if (loading) return <Loading />;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <div className="app">
            <Sidebar open={sidebarOpen} onNavigate={closeOnMobile} />
            {sidebarOpen && <div onClick={toggleSidebar} className="sidebar-backdrop" />}
            <div className="main">
                <Topbar sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar} />
                <main className="page">
                    <Suspense fallback={<Loading />}>
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/finance" element={<Finance />} />
                            <Route path="/meals" element={<Meals />} />
                            <Route path="/activity" element={<Activity />} />
                            <Route path="/notifications" element={<Notifications />} />
                            <Route path="/trash" element={<Trash />} />
                            <Route path="/settings" element={<Settings />} />
                            <Route path="/admin" element={
                                user.role === 'admin' ? <Admin /> : <Navigate to="/" replace />
                            } />
                        </Routes>
                    </Suspense>
                </main>
            </div>
        </div>
    );
}

function AuthGate({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();
    if (loading) return <Loading />;
    if (user) return <Navigate to="/" replace />;
    return <>{children}</>;
}

/** "/" is the landing page for visitors and the dashboard once logged in. */
function HomeOrLanding() {
    const { user, loading } = useAuth();
    // While Firebase restores a session, a returning user sees the loader
    // instead of a flash of the landing page.
    const maybeReturning = loading && localStorage.getItem('pmd_user') !== null;
    return user || maybeReturning ? <ProtectedShell /> : <Landing />;
}

function Shell() {
    const { pathname } = useLocation();
    const { user } = useAuth();
    const path = pathname.replace(/\/+$/, '') || '/';
    // Logged-in pages share one shell, so moving between them keeps the sidebar mounted.
    if (user && APP_PATHS.includes(path)) return <ProtectedShell />;
    return (
        <Suspense fallback={<Loading />}>
            <Routes>
                <Route path="/" element={<HomeOrLanding />} />
                <Route path="/login" element={<AuthGate><Login /></AuthGate>} />
                <Route path="/signup" element={<AuthGate><Signup /></AuthGate>} />
                <Route path="/forgot-password" element={<AuthGate><ForgotPassword /></AuthGate>} />
                <Route path="/privacy" element={<Privacy />} />
                {APP_PATHS.slice(1).map(p => <Route key={p} path={p} element={<ProtectedShell />} />)}
                <Route path="*" element={<NotFound />} />
            </Routes>
        </Suspense>
    );
}

export default function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <Router>
                    <PageMeta />
                    <Shell />
                    <AnalyticsNotice />
                </Router>
            </AuthProvider>
        </ThemeProvider>
    );
}
