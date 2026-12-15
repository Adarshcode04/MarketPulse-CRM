import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { authService } from '../../services/authService';
import { isValidEmail } from '../../utils/validators';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const trimmed = email.trim();
    if (!trimmed) {
      setError('Email address is required.');
      return;
    }
    if (!isValidEmail(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSuccessMessage('');
    setSubmitting(true);
    try {
      const res = await authService.forgotPassword(trimmed);
      setSuccessMessage(
        res?.message ||
          'If an active account exists for that email, password reset instructions have been sent.'
      );
    } catch (err) {
      setError(err.message || 'Unable to process password reset request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#151F32] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-card p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">Forgot your password?</h2>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          Enter your work email and we will send a single-use reset link.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-[#FB7185] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-4 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Work Email"
          type="email"
          icon={Mail}
          placeholder="you@company.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError('');
          }}
          error={error && !submitting ? error : ''}
          autoComplete="email"
          required
        />

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
        Remembered your password?{' '}
        <Link
          to="/login"
          className="font-semibold text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]"
        >
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
