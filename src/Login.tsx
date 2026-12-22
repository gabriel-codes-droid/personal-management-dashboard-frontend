import { useState, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from './auth';
import AuthLink from './AuthLink';
import AuthLayout from './AuthLayout';
import { track } from './tracking';
import { validateEmail } from './validation';
import { getFirebaseErrorMessage } from './firebaseErrorHandler';
import {
  Eye,
  EyeOff,
  AlertTriangle,
} from 'lucide-react';

function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const validate = (): boolean => {
        const errors: Record<string, string> = {};
        const emailError = validateEmail(email);
        if (emailError) errors.email = emailError;
        if (!password) errors.password = 'Password is required';
        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!validate()) return;
        setLoading(true);
        try {
            await login(email.trim(), password);
            track('login', { method: 'password' });
            navigate('/');
        } catch (err: any) {
            setFieldErrors({ form: getFirebaseErrorMessage(err) });
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout>
                <h1 className="auth-title">Welcome back</h1>
                <div className="auth-sub">Log in to pick up where you left off.</div>

                {fieldErrors.form && <div className="auth-error" role="alert">{fieldErrors.form}</div>}

                <form onSubmit={handleSubmit} noValidate>
                    <div className="field mb-md">
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            className={'input' + (fieldErrors.email ? ' invalid' : '')}
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={e => { setEmail(e.target.value); if (fieldErrors.email) setFieldErrors(f => ({ ...f, email: '' })); }}
                            required
                            autoComplete="email"
                        />
                        {fieldErrors.email && <div className="field-error">{fieldErrors.email}</div>}
                    </div>

                    <div className="field mb-md">
                        <label htmlFor="password">Password</label>
                        <div className="input-wrap">
                            <input
                                id="password"
                                className={'input' + (fieldErrors.password ? ' invalid' : '')}
                                type={showPassword ? 'text' : 'password'}
                                placeholder="••••••••"
                                value={password}
                                onChange={e => { setPassword(e.target.value); if (fieldErrors.password) setFieldErrors(f => ({ ...f, password: '' })); }}
                                required
                                autoComplete="current-password"
                            />
                            <button
                                type="button"
                                className="input-suffix"
                                onClick={() => setShowPassword(s => !s)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                title={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                            </button>
                        </div>
                        {fieldErrors.password && <div className="field-error"><AlertTriangle size={14} className="inline mr-1" /> {fieldErrors.password}</div>}
                    </div>

                    <button type="submit" className="btn primary auth-submit" disabled={loading}>
                        {loading ? <><span className="bars" aria-hidden="true"><b /><b /><b /></span> Logging in...</> : 'Log in'}
                    </button>
                </form>

                <div className="auth-footer">
                    <span>New here? <AuthLink to="/signup" data-track="login_to_signup">Create account</AuthLink></span>
                    <Link to="/forgot-password">Forgot password?</Link>
                </div>
        </AuthLayout>
    );
}

export default Login;
