import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Lock } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { authService } from '../../services/authService';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    if (!token) {
      setServerError('Reset token is missing or invalid. Request a new password reset link.');
      return;
    }

    const nextErrors = {};
    if (!newPassword || newPassword.length < 6) {
      nextErrors.newPassword = 'Password must be at least 6 characters.';
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setServerError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const res = await authService.resetPassword({
        token,
        newPassword,
        confirmPassword,
      });
      setSuccessMessage(
        res?.message || 'Password has been reset successfully. You can now sign in.'
      );
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setServerError(err.message || 'Password reset link is invalid or has expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#151F32] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-card p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">Set a new password</h2>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          Choose a strong password for your MarketPulse CRM account.
        </p>
      </div>

      {!token && !successMessage && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-[#FB7185] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Reset token is missing. Request a new password reset link.</span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-[#FB7185] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      {successMessage ? (
        <div className="space-y-4">
          <div
            role="status"
            className="px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
          <Link
            to="/login"
            className="block w-full text-center py-2.5 px-4 rounded-lg bg-[#5B5CE2] hover:bg-[#4F46E5] text-white text-sm font-semibold transition-colors"
          >
            Continue to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="relative">
            <Input
              label="New Password"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              placeholder="At least 6 characters"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                setErrors((prev) => ({ ...prev, newPassword: '' }));
              }}
              error={errors.newPassword}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-[33px] text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <Input
            label="Confirm New Password"
            type={showPassword ? 'text' : 'password'}
            icon={Lock}
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setErrors((prev) => ({ ...prev, confirmPassword: '' }));
            }}
            error={errors.confirmPassword}
            autoComplete="new-password"
            required
          />

          <Button type="submit" size="lg" className="w-full" disabled={submitting || !token}>
            {submitting ? 'Updating Password...' : 'Reset Password'}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
        Need a new reset link?{' '}
        <Link
          to="/forgot-password"
          className="font-semibold text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]"
        >
          Request Reset
        </Link>
      </p>
    </div>
  );
}
