import { useState, useEffect, FormEvent, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './auth';
import AuthLink from './AuthLink';
import AuthLayout from './AuthLayout';
import { track } from './tracking';
import { validateUsername, validateEmail, validatePassword, passwordStrength, PasswordStrength } from './validation';
import { getFirebaseErrorMessage } from './firebaseErrorHandler';
import { AlertTriangle, Check, Eye, EyeOff } from 'lucide-react';

type AvailabilityStatus = 'unknown' | 'checking' | 'available' | 'taken';

function Signup() {
    const navigate = useNavigate();
    const { signup, checkEmail, checkUsername } = useAuth();

    const [usernameRaw, setUsernameRaw] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);

    // availability: 'unknown' | 'checking' | 'available' | 'taken'
    const [emailStatus, setEmailStatus] = useState<AvailabilityStatus>('unknown');
    const [usernameStatus, setUsernameStatus] = useState<AvailabilityStatus>('unknown');

    const pwStrength: PasswordStrength = passwordStrength(password);
    const confirmMismatch = confirm.length > 0 && password !== confirm;

    // Username: only letters and numbers allowed. Strip anything else,
    // and show a warning hint when the value contains invalid chars.
    const hasInvalidChars = usernameRaw.length > 0 && !/^[A-Za-z0-9]+$/.test(usernameRaw);
    const username = usernameRaw.replace(/[^A-Za-z0-9]/g, '');

    // Debounced live check for email availability
    useEffect(() => {
        const trimmed = email.trim();
        // reset if the field is empty or has a syntax problem
        if (validateEmail(trimmed)) {
            setEmailStatus('unknown');
            return;
        }
        setEmailStatus('checking');
        const t = setTimeout(async () => {
            try {
                const available = await checkEmail(trimmed);
                setEmailStatus(available ? 'available' : 'taken');
            } catch {
                setEmailStatus('unknown');
            }
        }, 500);
        return () => clearTimeout(t);
    }, [email, checkEmail]);

    // Debounced live check for username availability
    useEffect(() => {
        const trimmed = username.trim();
        if (validateUsername(trimmed)) {
            setUsernameStatus('unknown');
            return;
        }
        setUsernameStatus('checking');
        const t = setTimeout(async () => {
            try {
                const available = await checkUsername(trimmed);
                setUsernameStatus(available ? 'available' : 'taken');
            } catch {
                setUsernameStatus('unknown');
            }
        }, 500);
        return () => clearTimeout(t);
    }, [username, checkUsername]);

    const onSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');

        // Re-run all validations at submit time so a "fresh" submit can't sneak past
        const errs: Record<string, string> = {};
        const uErr = validateUsername(username);
        if (uErr) errs.username = uErr;
        else if (usernameStatus === 'taken') errs.username = 'That username is already taken.';
        const eErr = validateEmail(email);
        if (eErr) errs.email = eErr;
        else if (emailStatus === 'taken') errs.email = 'This email is already registered. Try signing in instead.';
        const pErr = validatePassword(password);
        if (pErr) errs.password = pErr;
        if (!confirm) errs.confirm = 'Please confirm your password.';
        else if (password !== confirm) errs.confirm = 'Passwords do not match.';
        setFieldErrors(errs);
        if (Object.keys(errs).length > 0) return;

        setLoading(true);
        try {
            await signup(username.trim(), email.trim(), password);
            track('sign_up', { method: 'password' });
            navigate('/', { replace: true });
        } catch (err: any) {
            setError(getFirebaseErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    // On-blur live validation for clearer feedback
    const onUsernameBlur = () => setFieldErrors(f => ({ ...f, username: username ? validateUsername(username) : '' }));
    const onEmailBlur = () => setFieldErrors(f => ({ ...f, email: email ? validateEmail(email) : '' }));
    const onPasswordBlur = () => setFieldErrors(f => ({ ...f, password: password ? validatePassword(password) : '' }));
    const onConfirmBlur = () => {
        let msg = '';
        if (!confirm) msg = 'Please confirm your password.';
        else if (password !== confirm) msg = 'Passwords do not match.';
        setFieldErrors(f => ({ ...f, confirm: msg }));
    };

    const onUsernameChange = (e: ChangeEvent<HTMLInputElement>) => {
        setUsernameRaw(e.target.value);
        setFieldErrors(f => ({ ...f, username: '' }));
    };

    return (
        <AuthLayout>
                <h1 className="auth-title">Create your account</h1>
                <div className="auth-sub">A username, an email and a password. That is all.</div>

                {error && (
                    <div className="auth-error" role="alert">
                        <strong>Signup failed:</strong> {error}
                    </div>
                )}

                <form onSubmit={onSubmit} noValidate>
                    <div className="field mb-md">
                        <label htmlFor="username">Username</label>
                        <input
                            id="username"
                            className={'input' + (fieldErrors.username || usernameStatus === 'taken' ? ' invalid' : '')}
                            type="text"
                            placeholder="Letters and numbers only"
                            value={usernameRaw}
                            onChange={onUsernameChange}
                            onBlur={onUsernameBlur}
                            required
                            autoComplete="username"
                            maxLength={32}
                        />
                        {fieldErrors.username
                            ? <div className="field-error"><AlertTriangle size={14} /> {fieldErrors.username}</div>
                            : usernameStatus === 'taken'
                                ? <div className="field-error"><AlertTriangle size={14} /> That username is already taken.</div>
                                : usernameStatus === 'available'
                                    ? <div className="field-hint ok"><Check size={14} /> Username is available</div>
                                    : usernameStatus === 'checking'
                                        ? <div className="field-hint">Checking…</div>
                                        : hasInvalidChars
                                            ? <div className="field-hint warn"><AlertTriangle size={14} /> Only letters and numbers allowed.</div>
                                            : null
                        }
                    </div>
                    <div className="field mb-md">
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            className={'input' + (fieldErrors.email || emailStatus === 'taken' ? ' invalid' : '')}
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={e => { setEmail(e.target.value); if (fieldErrors.email) setFieldErrors(f => ({ ...f, email: '' })); }}
                            onBlur={onEmailBlur}
                            required
                            autoComplete="email"
                        />
                        {fieldErrors.email
                            ? <div className="field-error"><AlertTriangle size={14} /> {fieldErrors.email}</div>
                            : emailStatus === 'taken'
                                ? <div className="field-error"><AlertTriangle size={14} /> This email is already registered. <AuthLink to="/login">Log in?</AuthLink></div>
                                : null
                        }
                    </div>
                    <div className="field mb-md">
                        <label htmlFor="password">Password</label>
                        <div className="input-wrap">
                            <input
                                id="password"
                                className={'input' + (fieldErrors.password ? ' invalid' : '')}
                                type={showPassword ? 'text' : 'password'}
                                placeholder="At least 6 characters"
                                value={password}
                                onChange={e => { setPassword(e.target.value); if (fieldErrors.password) setFieldErrors(f => ({ ...f, password: '' })); }}
                                onBlur={onPasswordBlur}
                                required
                                autoComplete="new-password"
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
                        <div className="pw-strength" data-score={pwStrength.score}>
                            <div className="pw-bars">
                                <span></span><span></span><span></span><span></span>
                            </div>
                            <div className="pw-label">{pwStrength.label}</div>
                        </div>
                        {password.length > 0 && pwStrength.issues.length > 0 && (
                            <div className="pw-hints">Add: {pwStrength.issues.join(', ')}.</div>
                        )}
                        {fieldErrors.password && <div className="field-error"><AlertTriangle size={14} /> {fieldErrors.password}</div>}
                    </div>
                    <div className="field mb-md">
                        <label htmlFor="confirm">Confirm password</label>
                        <div className="input-wrap">
                            <input
                                id="confirm"
                                className={'input' + ((fieldErrors.confirm || confirmMismatch) ? ' invalid' : '')}
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Repeat your password"
                                value={confirm}
                                onChange={e => { setConfirm(e.target.value); if (fieldErrors.confirm) setFieldErrors(f => ({ ...f, confirm: '' })); }}
                                onBlur={onConfirmBlur}
                                required
                                autoComplete="new-password"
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
                        {fieldErrors.confirm && <div className="field-error"><AlertTriangle size={14} /> {fieldErrors.confirm}</div>}
                    </div>
                    <button type="submit" className="btn primary auth-submit" disabled={loading}>
                        {loading ? <><span className="bars" aria-hidden="true"><b /><b /><b /></span> Creating account...</> : 'Create account'}
                    </button>
                </form>

                <div className="auth-footer">
                    <span>Already have an account? <AuthLink to="/login">Log in</AuthLink></span>
                </div>
        </AuthLayout>
    );
}

export default Signup;
