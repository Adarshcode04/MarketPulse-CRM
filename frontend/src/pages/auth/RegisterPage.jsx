import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { isValidEmail } from '../../utils/validators';

const SELF_REGISTER_ROLES = [
  'Sales Representative',
  'Sales Manager',
  'Marketing Manager',
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Sales Representative',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors = {};
    if (!form.fullName.trim()) {
      nextErrors.fullName = 'Full name is required.';
    } else if (form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters.';
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setServerError('');
    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Unable to create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#151F32] border border-[#E2E8F0] dark:border-[#263449] rounded-xl shadow-card p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">Create your MarketPulse account</h2>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          Set up your role profile for B2B pipeline intelligence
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
          label="Full Name"
          icon={User}
          value={form.fullName}
          onChange={handleChange('fullName')}
          placeholder="e.g., Jordan Lee"
          error={errors.fullName}
          required
        />

        <Input
          label="Work Email"
          type="email"
          icon={Mail}
          value={form.email}
          onChange={handleChange('email')}
          placeholder="name@company.com"
          error={errors.email}
          required
        />

        <Select
          label="Role"
          value={form.role}
          onChange={handleChange('role')}
          options={SELF_REGISTER_ROLES}
          required
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          icon={Lock}
          value={form.password}
          onChange={handleChange('password')}
          placeholder="Minimum 6 characters"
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

        <Input
          label="Confirm Password"
          type={showPassword ? 'text' : 'password'}
          icon={Lock}
          value={form.confirmPassword}
          onChange={handleChange('confirmPassword')}
          placeholder="Re-enter your password"
          error={errors.confirmPassword}
          required
        />

        <Button type="submit" size="lg" className="w-full mt-2" disabled={submitting}>
          {submitting ? 'Creating Account...' : 'Create Account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#5B5CE2] dark:text-[#818CF8] hover:text-[#4F46E5] dark:hover:text-[#A5B4FC]">
          Sign in
        </Link>
      </p>
    </div>
  );
}
