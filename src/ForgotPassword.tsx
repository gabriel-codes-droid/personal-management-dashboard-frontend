import { useState, FormEvent } from 'react';
import { auth } from './api';
import AuthLink from './AuthLink';
import AuthLayout from './AuthLayout';
import { validateEmail } from './validation';
import { getFirebaseErrorMessage } from './firebaseErrorHandler';

// Firebase emails a reset link and hosts the "choose a new password" page itself,
// so this screen only needs to request the email.
function ForgotPassword() {
    const [sent, setSent] = useState(false);
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        const emailErr = validateEmail(email);
        if (emailErr) return setError(emailErr);

        setLoading(true);
        try {
            await auth.forgotPassword(email.trim());
            setSent(true);
        } catch (err: any) {
            // Don't reveal whether an account exists for this address.
            if (err?.code === 'auth/user-not-found') setSent(true);
            else setError(getFirebaseErrorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout>
            {sent ? (
                <>
                    <h1 className="auth-title">Check your email</h1>
                    <p className="auth-sub">If an account exists for <strong>{email.trim()}</strong>, a link to reset your password is on its way. Look in spam if you can't see it.</p>
                    <button type="button" className="btn auth-submit" onClick={() => setSent(false)}>Use a different email</button>
                </>
            ) : (
                <>
                    <h1 className="auth-title">Reset your password</h1>
                    <p className="auth-sub">Enter your account email and we'll send you a reset link.</p>
                    {error && <div className="auth-error" role="alert">{error}</div>}
                    <form onSubmit={submit} noValidate>
                        <div className="field">
                            <label htmlFor="email">Email</label>
                            <input id="email" className="input" type="email" placeholder="you@example.com" value={email}
                                onChange={e => setEmail(e.target.value)} autoComplete="email" autoFocus required />
                        </div>
                        <button type="submit" className="btn primary auth-submit" disabled={loading}>
                            {loading ? <><span className="spinner" /> Sending...</> : 'Send reset link'}
                        </button>
                    </form>
                </>
            )}
            <div className="auth-footer">
                <span>Remembered it? <AuthLink to="/login">Log in</AuthLink></span>
            </div>
        </AuthLayout>
    );
}

export default ForgotPassword;
