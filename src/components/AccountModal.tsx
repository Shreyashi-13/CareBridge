import React, { useEffect, useState } from 'react';
import { X, UserCog, KeyRound, Mail, Trash2, AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { carebridgeApi, AuthResponse } from '../services/api';

interface AccountModalProps {
  isOpen: boolean;
  fullName: string;
  email: string;
  emailVerified: boolean;
  role: 'patient' | 'caregiver';
  onClose: () => void;
  onAccountUpdated: (res: AuthResponse & { message?: string; verification_link?: string | null }) => void;
  onAccountDeleted: () => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  fullName,
  email,
  emailVerified,
  role,
  onClose,
  onAccountUpdated,
  onAccountDeleted
}) => {
  const [name, setName] = useState(fullName);
  const [newEmail, setNewEmail] = useState(email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [showDelete, setShowDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [verifyLink, setVerifyLink] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(fullName);
    setNewEmail(email);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setDeletePassword('');
    setShowDelete(false);
    setSaving(false);
    setDeleting(false);
    setError(null);
    setInfo(null);
    setVerifyLink(null);
  }, [isOpen, fullName, email]);

  if (!isOpen) return null;

  const emailChanged = newEmail.trim().toLowerCase() !== email.trim().toLowerCase();
  const passwordChangeRequested = newPassword.length > 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setVerifyLink(null);

    if (passwordChangeRequested) {
      if (newPassword.length < 8) {
        setError('New password must be at least 8 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('The two new passwords do not match.');
        return;
      }
    }
    if ((emailChanged || passwordChangeRequested) && !currentPassword) {
      setError('Enter your current password to change your email or password.');
      return;
    }

    const payload: Record<string, string> = {};
    if (name.trim() && name.trim() !== fullName) payload.full_name = name.trim();
    if (emailChanged) payload.email = newEmail.trim().toLowerCase();
    if (passwordChangeRequested) payload.new_password = newPassword;
    if (payload.email || payload.new_password) payload.current_password = currentPassword;

    if (Object.keys(payload).length === 0) {
      setInfo('Nothing to change.');
      return;
    }

    setSaving(true);
    try {
      const res = await carebridgeApi.updateAccount(payload);
      onAccountUpdated(res);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setInfo(res.message || 'Account updated.');
      if (res.verification_link) {
        setVerifyLink(res.verification_link);
      }
    } catch (err: any) {
      setError(err?.message || 'Could not update the account.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!deletePassword) {
      setError('Enter your password to delete the account.');
      return;
    }
    setDeleting(true);
    try {
      await carebridgeApi.deleteAccount(deletePassword);
      onAccountDeleted();
    } catch (err: any) {
      setError(err?.message || 'Could not delete the account.');
      setDeleting(false);
    }
  };

  const handleOpenVerify = async () => {
    // Verification link is already present only when email delivery failed.
    if (verifyLink) {
      const match = verifyLink.match(/verify_token=([^&]+)/);
      if (match) {
        try {
          const res = await carebridgeApi.verifyEmail(decodeURIComponent(match[1]));
          onAccountUpdated(res);
          setVerifyLink(null);
          setInfo('Email verified.');
        } catch (err: any) {
          setError(err?.message || 'Could not verify the email.');
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl border border-gray-100 relative space-y-5 max-h-[92vh] overflow-y-auto animate-scale-in">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#17324D] text-[#8BC43F] flex items-center justify-center shadow-xs">
            <UserCog className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#17324D]">Account Settings</h2>
            <p className="text-xs text-[#343B38]/70">
              {role === 'patient' ? 'Patient account' : 'Caregiver account'} • {email}
            </p>
          </div>
        </div>

        {!emailVerified && (
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
            <p className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4" /> Your new email is not verified yet.
            </p>
            {verifyLink ? (
              <button
                type="button"
                onClick={handleOpenVerify}
                className="px-3 py-1.5 rounded-full bg-[#8BC43F] text-white font-bold text-[11px]"
              >
                Verify email now (email delivery is not configured)
              </button>
            ) : (
              <p className="text-[11px]">Open the verification link sent to {email}.</p>
            )}
          </div>
        )}

        {error && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        {info && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {info}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
              required
              minLength={2}
            />
          </div>

          <div>
            <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                required
              />
            </div>
          </div>

          <div className="pt-2 border-t border-gray-100 space-y-3">
            <p className="font-bold text-[#17324D] flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-[#3E754B]" /> Change Password
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (optional)"
                className="w-full px-3.5 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                autoComplete="new-password"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-3.5 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                autoComplete="new-password"
              />
            </div>
          </div>

          {(emailChanged || passwordChangeRequested) && (
            <div>
              <label className="block font-bold text-gray-500 uppercase tracking-wider mb-1">
                Current Password <span className="normal-case font-normal">(needed to save these changes)</span>
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#F7F9F4] rounded-xl border border-gray-200 text-[#17324D] font-medium focus:outline-none focus:border-[#8BC43F]"
                autoComplete="current-password"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full bg-white text-gray-600 border border-gray-200 hover:bg-gray-100 font-semibold"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white font-bold shadow-xs disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-gray-100">
          {!showDelete ? (
            <button
              type="button"
              onClick={() => {
                setShowDelete(true);
                setError(null);
                setInfo(null);
              }}
              className="flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-red-600"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete my account
            </button>
          ) : (
            <form onSubmit={handleDelete} className="space-y-3 p-4 rounded-2xl bg-red-50/60 border border-red-200">
              <p className="text-xs font-bold text-red-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Delete account permanently?
              </p>
              <p className="text-[11px] text-red-700/90 leading-relaxed">
                {role === 'patient'
                  ? 'This removes your health profile, journal, vitals, records, appointments and caregiver links. This cannot be undone.'
                  : 'This removes your caregiver account and all patient links. Patient data stays with the patients.'}
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password"
                  className="flex-1 px-3.5 py-2 bg-white rounded-xl border border-red-200 text-xs text-[#17324D] focus:outline-none focus:border-red-400"
                  autoComplete="current-password"
                  required
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDelete(false);
                      setDeletePassword('');
                    }}
                    className="px-3 py-2 rounded-full bg-white border border-gray-200 text-xs font-semibold text-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={deleting}
                    className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-60"
                  >
                    {deleting ? 'Deleting...' : 'Delete Account'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>

        <p className="text-[11px] text-gray-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#8BC43F]" />
          Changes are saved to your CareBridge account on the server.
        </p>
      </div>
    </div>
  );
};
