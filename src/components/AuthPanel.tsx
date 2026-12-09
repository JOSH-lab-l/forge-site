import { AlertCircle, CheckCircle2, KeyRound, Mail, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { VALIDATION_RULES } from '../services/forgeService';

export type AuthMode = 'login' | 'register' | 'reset';

interface AuthPanelProps {
  initialMode?: AuthMode;
  allowRegister?: boolean;
  title?: string;
  subtitle?: string;
  onSuccess?: () => void;
}

export function AuthPanel({
  initialMode = 'login',
  allowRegister = true,
  title,
  subtitle,
  onSuccess,
}: AuthPanelProps) {
  const {
    loginWithEmail,
    registerWithEmail,
    signInWithGoogle,
    sendResetPasswordEmail,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanEmail = email.trim();
    if (!VALIDATION_RULES.emailPattern.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      setBusy(true);
      try {
        await sendResetPasswordEmail(cleanEmail);
        setNotice(
          'If an account exists for that email, a password reset link has been sent.'
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to send reset email.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register') {
      if (!allowRegister) {
        setError('Public account registration is disabled on this portal.');
        return;
      }
      if (fullName.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }

      setBusy(true);
      try {
        await registerWithEmail(fullName, cleanEmail, password);
        setNotice(
          'Account created. A verification link has been sent to your email address.'
        );
        onSuccess?.();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to create account.');
      } finally {
        setBusy(false);
      }
      return;
    }

    // Login
    setBusy(true);
    try {
      await loginWithEmail(cleanEmail, password);
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-6 sm:p-8 space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold text-white">
          {title ||
            (mode === 'login'
              ? 'Sign In to INNOVATION FORGE'
              : mode === 'register'
                ? 'Create Your Account'
                : 'Reset Your Password')}
        </h2>
        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
          {subtitle ||
            (mode === 'login'
              ? 'Access your member dashboard, application status, or continue your registration.'
              : mode === 'register'
                ? 'Create an authenticated account before completing your membership application.'
                : 'Enter your registered email address to receive a Firebase password reset link.')}
        </p>
      </div>

      {/* Mode Switcher */}
      {allowRegister && (
        <div
          role="tablist"
          aria-label="Authentication mode"
          className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#050A14] border border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'login'
                ? 'bg-[#2563EB] text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => switchMode('register')}
            className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'register'
                ? 'bg-[#FF6B00] text-[#050A14]'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/50 bg-red-950/30 p-3.5 flex items-start gap-2.5 text-xs text-red-200"
        >
          <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/40 bg-emerald-950/25 p-3.5 flex items-start gap-2.5 text-xs text-emerald-200"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {mode === 'register' && allowRegister && (
          <div>
            <label
              htmlFor="auth-fullName"
              className="block text-xs font-medium text-slate-200 mb-1.5"
            >
              Full Name
            </label>
            <input
              id="auth-fullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-medium text-slate-200 mb-1.5"
          >
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        {mode !== 'reset' && (
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-200"
              >
                Password
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => switchMode('reset')}
                  className="text-xs text-[#3B82F6] hover:text-white transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <input
              id="auth-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        )}

        {mode === 'register' && allowRegister && (
          <div>
            <label
              htmlFor="auth-confirm-password"
              className="block text-xs font-medium text-slate-200 mb-1.5"
            >
              Confirm Password
            </label>
            <input
              id="auth-confirm-password"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-lg border border-slate-700 bg-[#050A14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {mode === 'login' && <KeyRound className="h-4 w-4" />}
          {mode === 'register' && <UserPlus className="h-4 w-4" />}
          {mode === 'reset' && <Mail className="h-4 w-4" />}
          <span>
            {busy
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Send Reset Link'}
          </span>
        </button>
      </form>

      {mode === 'reset' ? (
        <button
          type="button"
          onClick={() => switchMode('login')}
          className="w-full text-center text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
        >
          Back to Login
        </button>
      ) : (
        <div className="space-y-4">
          <div className="relative flex items-center">
            <div className="flex-grow border-t border-slate-800" />
            <span className="px-3 text-[11px] text-slate-500">or</span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogle()}
            className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg border border-slate-700 bg-[#050A14] text-sm font-semibold text-white hover:border-[#3B82F6] disabled:opacity-60 transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
        </div>
      )}
    </div>
  );
}
