import React, { useEffect, useState } from 'react';
import { carebridgeApi, setSessionAuth } from '../services/api';
import {
  HeartPulse,
  Lock,
  Mail,
  ArrowRight,
  User,
  Users,
  X,
  KeyRound,
  CheckCircle2,
  MailCheck,
  ArrowLeft
} from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  initialRole: 'patient' | 'caregiver';
  onClose: () => void;
  onLoginSuccess: (role: 'patient' | 'caregiver') => void;
  resetToken?: string | null;
  onResetTokenClear?: () => void;
}

type Mode = 'login' | 'register' | 'forgot' | 'reset' | 'verify';

const DEMO = {
  patient: { email: 'johnathan@carebridge.ai', password: 'patient123' },
  caregiver: { email: 'eleanor@carebridge.ai', password: 'caregiver123' }
};

function tokenFromLink(link: string | null | undefined, param: string): string | null {
  if (!link) return null;
  try {
    const url = new URL(link, window.location.origin);
    return url.searchParams.get(param);
  } catch {
    const match = link.match(new RegExp(`${param}=([^&]+)`));
    return match ? decodeURIComponent(match[1]) : null;
  }
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  initialRole,
  onClose,
  onLoginSuccess,
  resetToken,
  onResetTokenClear
}) => {
  const [mode, setMode] = useState<Mode>('login');
  const [role, setRole] = useState<'patient' | 'caregiver'>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(DEMO[initialRole].email);
  const [password, setPassword] = useState(DEMO[initialRole].password);
  const [inviteCode, setInviteCode] = useState('');
  const [resetTokenValue, setResetTokenValue] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [pending, setPending] = useState<{
    email: string;
    message: string;
    verificationLink?: string | null;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(resetToken ? 'reset' : 'login');
    setRole(initialRole);
    setEmail(resetToken ? '' : DEMO[initialRole].email);
    setPassword(resetToken ? '' : DEMO[initialRole].password);
    setFullName('');
    setInviteCode('');
    setResetTokenValue(resetToken || '');
    setNewPassword('');
    setConfirmPassword('');
    setError(null);
    setInfo(null);
    setNeedsVerification(false);
    setPending(null);
  }, [isOpen, initialRole, resetToken]);

  if (!isOpen) return null;

  const handleRoleChange = (newRole: 'patient' | 'caregiver') => {
    setRole(newRole);
    setError(null);
    setNeedsVerification(false);
    if (mode === 'login') {
      setEmail(DEMO[newRole].email);
      setPassword(DEMO[newRole].password);
    }
  };

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    setError(null);
    setInfo(null);
    setNeedsVerification(false);
    if (nextMode === 'register') {
      setEmail('');
      setPassword('');
      setFullName('');
      setInviteCode('');
    } else if (nextMode === 'forgot') {
      setEmail(role === 'patient' ? DEMO.patient.email : '');
    } else if (nextMode === 'login') {
      setEmail(DEMO[role].email);
      setPassword(DEMO[role].password);
      if (resetToken) onResetTokenClear?.();
    }
  };

  const completeLogin = (res: {
    access_token: string;
    role: 'patient' | 'caregiver';
    full_name: string;
    email: string;
    patient_id: number | null;
    email_verified?: boolean;
  }) => {
    setSessionAuth(res.access_token, res.role, res.full_name, res.patient_id, {
      email: res.email,
      emailVerified: res.email_verified ?? true
    });
    onLoginSuccess(res.role);
  };

  const handleVerify = async (token: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await carebridgeApi.verifyEmail(token);
      completeLogin(res);
    } catch (err: any) {
      setError(err?.message || 'Could not verify this link. Request a new one.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (targetEmail: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await carebridgeApi.resendVerification(targetEmail);
      setPending({
        email: targetEmail,
        message: res.message,
        verificationLink: res.verification_link
      });
      setMode('verify');
      setNeedsVerification(false);
    } catch (err: any) {
      setError(err?.message || 'Could not resend the verification email.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'login') {
        const res = await carebridgeApi.login(email, password, role);
        completeLogin(res);
      } else if (mode === 'register') {
        if (password.length < 8) {
          setError('Password must be at least 8 characters.');
          return;
        }
        if (role === 'caregiver' && inviteCode.trim().length < 4) {
          setError("Enter the patient's invite code to connect.");
          return;
        }
        const res = await carebridgeApi.register(
          email,
          password,
          fullName,
          role,
          role === 'caregiver' ? inviteCode.trim().toUpperCase() : undefined
        );
        setPending({
          email: res.email,
          message: res.message,
          verificationLink: res.verification_link
        });
        setMode('verify');
      } else if (mode === 'forgot') {
        const res = await carebridgeApi.forgotPassword(email);
        const token = tokenFromLink(res.reset_link, 'reset_token');
        if (token) {
          setResetTokenValue(token);
          setMode('reset');
          setInfo('Email delivery is not configured. Use the secure form below to set a new password.');
        } else {
          setInfo(res.message);
        }
      } else if (mode === 'reset') {
        if (newPassword.length < 8) {
          setError('Password must be at least 8 characters.');
          return;
        }
        if (newPassword !== confirmPassword) {
          setError('The two passwords do not match.');
          return;
        }
        const res = await carebridgeApi.resetPassword(resetTokenValue, newPassword);
        setMode('login');
        setEmail(DEMO[role].email);
        setPassword('');
        setResetTokenValue('');
        setNewPassword('');
        setConfirmPassword('');
        setInfo(res.message);
        onResetTokenClear?.();
      }
    } catch (err: any) {
      const msg = err?.message || 'Something went wrong. Please try again.';
      setError(msg);
      if (mode === 'login' && /not verified/i.test(msg)) {
        setNeedsVerification(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const title =
    mode === 'login'
      ? 'Welcome to CareBridge AI'
      : mode === 'register'
      ? 'Create your CareBridge account'
      : mode === 'verify'
      ? 'Verify your email'
      : mode === 'forgot'
      ? 'Reset your password'
      : 'Choose a new password';

  const subtitle =
    mode === 'login'
      ? 'Select your account type to access your secure portal.'
      : mode === 'register'
      ? "Patients get an invite code after sign up. Caregivers need it to connect."
      : mode === 'verify'
      ? 'We send a verification link before the first sign in.'
      : mode === 'forgot'
      ? 'Enter your account email to get a reset link.'
      : 'Your reset link is valid for 30 minutes.';

  const verifyToken = tokenFromLink(pending?.verificationLink, 'verify_token');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-md p-6 sm:p-8 shadow-2xl border border-gray-100 relative space-y-5 max-h-[90vh] overflow-y-auto animate-scale-in">

        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-[#8BC43F] text-white flex items-center justify-center mx-auto shadow-sm">
            {mode === 'verify' ? <MailCheck className="w-6 h-6" /> : mode === 'forgot' || mode === 'reset' ? <KeyRound className="w-6 h-6" /> : <HeartPulse className="w-6 h-6" />}
          </div>
          <h2 className="text-2xl font-bold text-[#17324D]">{title}</h2>
          <p className="text-xs text-[#343B38]/70">{subtitle}</p>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium text-center space-y-2">
            <p>{error}</p>
            {needsVerification && (
              <button
                type="button"
                onClick={() => handleResend(email)}
                disabled={loading}
                className="text-xs font-bold text-[#3E754B] underline disabled:opacity-50"
              >
                Resend verification email
              </button>
            )}
          </div>
        )}

        {info && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium text-center">
            {info}
          </div>
        )}

        {mode === 'verify' && pending && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#F7F9F4] border border-gray-200 text-xs text-[#343B38] space-y-2">
              <p className="flex items-start gap-2 font-semibold text-[#17324D]">
                <CheckCircle2 className="w-4 h-4 text-[#8BC43F] shrink-0 mt-0.5" />
                <span>{pending.message}</span>
              </p>
              <p className="text-[11px] text-gray-500 pl-6">
                Account: <strong>{pending.email}</strong>
              </p>
            </div>

            {verifyToken && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => handleVerify(verifyToken)}
                  disabled={loading}
                  className="w-full py-3.5 rounded-full font-bold text-xs shadow-md bg-[#8BC43F] hover:bg-[#7cb435] text-white flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  <MailCheck className="w-4 h-4" />
                  <span>{loading ? 'Verifying...' : 'Verify email now'}</span>
                </button>
                <p className="text-[11px] text-gray-400 text-center">
                  Email delivery is not configured on this server, so the link is shown here as a fallback.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => handleResend(pending.email)}
              disabled={loading}
              className="w-full py-2.5 rounded-full text-xs font-semibold text-[#3E754B] border border-gray-200 hover:bg-[#F7F9F4] disabled:opacity-60"
            >
              {loading ? 'Sending...' : 'Resend verification email'}
            </button>
          </div>
        )}

        {(mode === 'login' || mode === 'register') && (
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#F7F9F4] border border-gray-200">
            <button
              type="button"
              onClick={() => handleRoleChange('patient')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                role === 'patient'
                  ? 'bg-white text-[#17324D] shadow-xs border border-gray-200/80'
                  : 'text-gray-500 hover:text-[#17324D]'
              }`}
            >
              <User className="w-3.5 h-3.5 text-[#8BC43F]" />
              <span>Patient</span>
            </button>

            <button
              type="button"
              onClick={() => handleRoleChange('caregiver')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                role === 'caregiver'
                  ? 'bg-[#17324D] text-white shadow-xs'
                  : 'text-gray-500 hover:text-[#17324D]'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-[#8BC43F]" />
              <span>Caregiver</span>
            </button>
          </div>
        )}

        {mode !== 'verify' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                  placeholder="e.g. Priya Sharma"
                  required
                  minLength={2}
                />
              </div>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  {mode === 'forgot' ? 'Account Email' : role === 'patient' ? 'Patient Email' : 'Caregiver Email'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                    required
                  />
                </div>
              </div>
            )}

            {(mode === 'login' || mode === 'register') && (
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  Password {mode === 'register' && <span className="normal-case font-normal">(min 8 characters)</span>}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                    required
                    minLength={mode === 'register' ? 8 : undefined}
                  />
                </div>
              </div>
            )}

            {mode === 'register' && role === 'caregiver' && (
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                  Patient Invite Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] font-medium tracking-wider focus:outline-none focus:border-[#8BC43F]"
                    placeholder="e.g. JOHN2026"
                    required
                    minLength={4}
                    maxLength={16}
                  />
                </div>
                <p className="text-[11px] text-gray-400 mt-1">
                  The patient can copy this code from Caregiver Sync. You can add more patients later.
                </p>
              </div>
            )}

            {mode === 'reset' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    New Password <span className="normal-case font-normal">(min 8 characters)</span>
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                    required
                    minLength={8}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-xs text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                    required
                    minLength={8}
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 rounded-full font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 text-white disabled:opacity-60 ${
                role === 'caregiver' && mode !== 'forgot' && mode !== 'reset'
                  ? 'bg-[#17324D] hover:bg-black'
                  : 'bg-[#8BC43F] hover:bg-[#7cb435]'
              }`}
            >
              <span>
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                  ? role === 'caregiver' ? 'Enter Caregiver Family Hub' : 'Sign In to Patient Portal'
                  : mode === 'register'
                  ? 'Create Account'
                  : mode === 'forgot'
                  ? 'Send Reset Link'
                  : 'Update Password'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-gray-100 text-center space-y-2">
          {mode === 'login' && (
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="text-xs font-semibold text-[#3E754B] hover:underline"
            >
              Forgot password?
            </button>
          )}

          {mode === 'login' || mode === 'register' ? (
            <div>
              <button
                type="button"
                onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
                className="text-xs font-semibold text-[#3E754B] hover:underline"
              >
                {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Sign in'}
              </button>
            </div>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="text-xs font-semibold text-[#3E754B] hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" /> Back to sign in
              </button>
            </div>
          )}

          {mode === 'login' && (
            <p className="text-[11px] text-gray-400">
              Demo accounts are pre-filled. Start the backend server before you sign in.
            </p>
          )}
        </div>

      </div>
    </div>
  );
};
