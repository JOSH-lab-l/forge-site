import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  LogOut,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { AuthPanel } from '../components/AuthPanel';
import { useAuth } from '../context/AuthContext';
import { PageRoute } from '../types/forge';

interface AuthPageProps {
  onNavigate: (route: PageRoute, param?: string) => void;
}

export function AuthPage({ onNavigate }: AuthPageProps) {
  const {
    user,
    profile,
    authReady,
    isAdmin,
    resendVerificationEmail,
    refreshUserState,
    signOutUser,
  } = useAuth();
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [busyVerify, setBusyVerify] = useState(false);

  const handleResend = async () => {
    setVerifyNotice(null);
    setVerifyError(null);
    setBusyVerify(true);
    try {
      await resendVerificationEmail();
      setVerifyNotice('Verification email sent. Check your inbox and spam folder.');
    } catch (err) {
      setVerifyError(
        err instanceof Error ? err.message : 'Unable to send verification email.'
      );
    } finally {
      setBusyVerify(false);
    }
  };

  const handleRefresh = async () => {
    setVerifyNotice(null);
    setVerifyError(null);
    setBusyVerify(true);
    try {
      await refreshUserState();
      setVerifyNotice('Account verification status refreshed.');
    } catch {
      setVerifyError('Unable to refresh account state right now.');
    } finally {
      setBusyVerify(false);
    }
  };

  return (
    <div>
      <section className="border-b border-slate-800/80 bg-[#0B1221]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-xs font-semibold tracking-wider text-[#3B82F6] mb-3">
            Member Authentication
          </p>
          <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold tracking-tight text-white max-w-3xl leading-[1.12]">
            Access Your INNOVATION FORGE Account
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-[68ch]">
            Sign in with your email and password or Google account to apply for
            membership, track review decisions, or enter your Member Dashboard.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-7 space-y-4">
              <p className="font-mono text-xs text-[#FF6B00]">
                Account Lifecycle
              </p>
              <h2 className="text-xl font-semibold text-white">
                How Membership Access Works
              </h2>
              <ul className="space-y-3 pt-2 text-sm text-slate-300">
                <li className="border-t border-slate-800/80 pt-3">
                  <span className="font-semibold text-white block">
                    01 · Account Registration &amp; Verification
                  </span>
                  Create an account using email &amp; password or Google sign-in, and verify your email address.
                </li>
                <li className="border-t border-slate-800/80 pt-3">
                  <span className="font-semibold text-white block">
                    02 · Membership Application
                  </span>
                  Submit your skills, motivation, and preferred innovation tracks on the Join page.
                </li>
                <li className="border-t border-slate-800/80 pt-3">
                  <span className="font-semibold text-white block">
                    03 · Administrator Review &amp; Track Assignment
                  </span>
                  Administrators review applications, assign official innovation tracks, and activate full member access.
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7">
            {!authReady ? (
              <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-8 text-sm text-slate-400">
                Checking authentication session...
              </div>
            ) : user ? (
              <div className="rounded-xl border border-slate-800 bg-[#0B1221] p-7 sm:p-9 space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-5">
                  <div className="space-y-1">
                    <p className="font-mono text-xs text-[#3B82F6]">
                      Authenticated Session
                    </p>
                    <h2 className="text-2xl font-bold text-white">
                      {profile?.fullName || user.displayName || 'Forge Account'}
                    </h2>
                    <p className="text-sm text-slate-300">{user.email}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-slate-500 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>

                {!user.emailVerified && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-950/25 p-4 space-y-3">
                    <div className="flex items-start gap-2.5 text-xs text-amber-100">
                      <AlertCircle className="h-4 w-4 text-[#FF6B00] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-white">
                          Email Verification Pending
                        </p>
                        <p className="text-amber-100/85 mt-0.5 leading-relaxed">
                          Verify your email address using the link sent to{' '}
                          <span className="font-mono">{user.email}</span>, then
                          click Refresh Status.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={busyVerify}
                        onClick={() => void handleResend()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FF6B00] text-[#050A14] text-xs font-semibold hover:bg-[#ff7f24] disabled:opacity-60 cursor-pointer"
                      >
                        <MailCheck className="h-3.5 w-3.5" />
                        Resend Verification Email
                      </button>
                      <button
                        type="button"
                        disabled={busyVerify}
                        onClick={() => void handleRefresh()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700 bg-[#050A14] text-xs font-semibold text-white hover:border-[#3B82F6] disabled:opacity-60 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refresh Status
                      </button>
                    </div>
                  </div>
                )}

                {user.emailVerified && (
                  <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-3.5 flex items-center gap-2.5 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    <span>Email address verified.</span>
                  </div>
                )}

                {verifyNotice && (
                  <p className="text-xs text-emerald-300">{verifyNotice}</p>
                )}
                {verifyError && (
                  <p className="text-xs text-red-400">{verifyError}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('dashboard')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#FF6B00] text-[#050A14] text-sm font-semibold hover:bg-[#ff7f24] transition-colors cursor-pointer"
                  >
                    Open Member Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('join')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-slate-700 bg-[#050A14] text-sm font-semibold text-white hover:border-[#3B82F6] transition-colors cursor-pointer"
                  >
                    Membership Application
                  </button>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onNavigate('portal')}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-[#3B82F6]/60 bg-[#050A14] text-sm font-semibold text-[#3B82F6] hover:text-white hover:border-[#3B82F6] transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Open Administrator Portal
                  </button>
                )}
              </div>
            ) : (
              <AuthPanel
                initialMode="login"
                allowRegister={true}
                onSuccess={() => onNavigate('dashboard')}
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
