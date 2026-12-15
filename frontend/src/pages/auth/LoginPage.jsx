import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import { isValidEmail } from '../../utils/validators';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [form, setForm] = useState({
    email: '',
    password: '',
    rememberMe: true,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotNotice, setForgotNotice] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSubmitting, setForgotSubmitting] = useState(false);

  const destination = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!form.email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.password.trim()) {
      nextErrors.password = 'Password is required.';
    } else if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setServerError('');
    setSubmitting(true);
    try {
      await login({
        email: form.email.trim(),
        password: form.password,
        rememberMe: form.rememberMe,
      });
      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    if (forgotSubmitting) return;
    if (!isValidEmail(forgotEmail)) {
      setForgotError('Please enter a valid email address.');
      setForgotNotice('');
      return;
    }

    setForgotError('');
    setForgotNotice('');
    setForgotSubmitting(true);
    try {
      const res = await authService.forgotPassword(forgotEmail.trim());
      setForgotNotice(
        res?.message ||
          'If an active account exists for that email, password reset instructions have been sent.'
      );
    } catch (err) {
      setForgotError(err.message || 'Unable to send password reset email right now.');
    } finally {
      setForgotSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#151F32] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-card p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">Sign in to MarketPulse</h2>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          Access your revenue intelligence workspace
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-[#FB7185] flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Work Email"
          type="email"
          icon={Mail}
          value={form.email}
          onChange={(e) => {
            setForm((prev) => ({ ...prev, email: e.target.value }));
            if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
            if (serverError) setServerError('');
          }}
          placeholder="you@company.com"
          error={errors.email}
          required
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          icon={Lock}
          value={form.password}
          onChange={(e) => {
            setForm((prev) => ({ ...prev, password: e.target.value }));
            if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
            if (serverError) setServerError('');
          }}
          placeholder="Enter your password (min. 6 chars)"
          error={errors.password}
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="text-[#94A3B8] hover:text-[#475569] dark:hover:text-[#CBD5E1] p-1"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          }
        />

        <div className="flex items-center justify-between text-xs pt-1">
          <label className="inline-flex items-center gap-2 text-[#475569] dark:text-[#CBD5E1] cursor-pointer">
            <input
              type="checkbox"
              checked={form.rememberMe}
              onChange={(e) => setForm((prev) => ({ ...prev, rememberMe: e.target.checked }))}
              className="rounded border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-[#5B5CE2] dark:text-[#818CF8] focus:ring-[#5B5CE2]"
            />
            <span>Remember me</span>
          </label>

          <button
            type="button"
            onClick={() => {
              setForgotEmail(form.email);
              setForgotNotice('');
              setForgotOpen(true);
            }}
            className="font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]"
          >
            Forgot password?
          </button>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Signing In...' : 'Sign In'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]">
          Create an account
        </Link>
      </p>

      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Password"
        subtitle="Enter your work email to receive a single-use password reset link."
        size="sm"
        footer={
          <div className="flex items-center justify-between w-full">
            <Link
              to="/forgot-password"
              onClick={() => setForgotOpen(false)}
              className="text-xs font-medium text-[#5B5CE2] dark:text-[#818CF8] hover:underline"
            >
              Open full recovery page
            </Link>
            <Button variant="secondary" onClick={() => setForgotOpen(false)}>
              Close
            </Button>
          </div>
        }
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <Input
            label="Account Email"
            type="email"
            value={forgotEmail}
            onChange={(e) => {
              setForgotEmail(e.target.value);
              setForgotError('');
            }}
            placeholder="you@company.com"
            required
          />
          {forgotError && (
            <p
              role="alert"
              className="text-xs text-rose-700 dark:text-[#FB7185] bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg p-3"
            >
              {forgotError}
            </p>
          )}
          {forgotNotice && (
            <p
              role="status"
              className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-lg p-3"
            >
              {forgotNotice}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={forgotSubmitting}>
            {forgotSubmitting ? 'Sending Reset Link...' : 'Request Reset Link'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
