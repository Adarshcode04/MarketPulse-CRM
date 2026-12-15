import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Camera, CheckCircle2, Eye, EyeOff, KeyRound, Trash2, User } from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import { changePassword } from '../../services/userService';
import { getInitials } from '../../utils/formatters';
import { isValidEmail } from '../../utils/validators';

export default function ProfilePage() {
  const { user, refreshProfile, updateProfile, uploadAvatar, removeAvatar } = useAuth();
  const avatarInputRef = useRef(null);
  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    role: user?.role || 'Member',
    department: user?.department || '',
    phone: user?.phone || '',
    location: user?.location || '',
  });
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});
  const [profileServerError, setProfileServerError] = useState('');
  const [profileSaved, setProfileSaved] = useState('');

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordServerError, setPasswordServerError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState('');
  const [avatarNotice, setAvatarNotice] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [pendingAvatarFile, setPendingAvatarFile] = useState(null);
  const [pendingAvatarPreview, setPendingAvatarPreview] = useState('');

  useEffect(() => {
    setAvatarBroken(false);
  }, [user?.avatarUrl]);

  useEffect(() => {
    return () => {
      if (pendingAvatarPreview) {
        URL.revokeObjectURL(pendingAvatarPreview);
      }
    };
  }, [pendingAvatarPreview]);

  const clearPendingAvatar = () => {
    if (pendingAvatarPreview) {
      URL.revokeObjectURL(pendingAvatarPreview);
    }
    setPendingAvatarFile(null);
    setPendingAvatarPreview('');
  };

  const handleAvatarSelected = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || avatarBusy) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setAvatarError('Please select a JPEG, PNG, or WebP image.');
      setAvatarNotice('');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError('Profile image must be 2 MB or smaller.');
      setAvatarNotice('');
      return;
    }

    clearPendingAvatar();
    setAvatarError('');
    setAvatarNotice('');
    setPendingAvatarFile(file);
    setPendingAvatarPreview(URL.createObjectURL(file));
  };

  const handleAvatarUploadConfirm = async () => {
    if (!pendingAvatarFile || avatarBusy) return;
    setAvatarError('');
    setAvatarNotice('');
    setAvatarBusy(true);
    try {
      await uploadAvatar(pendingAvatarFile);
      clearPendingAvatar();
      setAvatarNotice('Profile picture updated successfully.');
    } catch (err) {
      setAvatarError(err.message || 'Unable to upload profile picture.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleAvatarRemove = async () => {
    if (avatarBusy || !user?.avatarUrl) return;
    setAvatarError('');
    setAvatarNotice('');
    setAvatarBusy(true);
    try {
      await removeAvatar();
      setAvatarNotice('Profile picture removed.');
    } catch (err) {
      setAvatarError(err.message || 'Unable to remove profile picture.');
    } finally {
      setAvatarBusy(false);
    }
  };

  // Fetch latest profile from GET /api/auth/me on mount
  useEffect(() => {
    let active = true;
    setLoadingProfile(true);
    refreshProfile()
      .catch((err) => {
        if (active) setProfileServerError(err.message || 'Unable to load profile.');
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'Member',
      department: user.department || '',
      phone: user.phone || '',
      location: user.location || '',
    });
  }, [user]);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    if (savingProfile) return;

    const errs = {};
    if (!profile.name.trim()) {
      errs.name = 'Full name is required.';
    } else if (profile.name.trim().length < 2) {
      errs.name = 'Full name must be at least 2 characters.';
    }
    if (!isValidEmail(profile.email)) errs.email = 'Enter a valid email address.';

    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      setProfileSaved('');
      return;
    }

    setProfileErrors({});
    setProfileServerError('');
    setProfileSaved('');
    setSavingProfile(true);

    try {
      await updateProfile({
        name: profile.name.trim(),
        email: profile.email.trim(),
        department: profile.department.trim(),
        phone: profile.phone.trim(),
        location: profile.location.trim(),
      });
      setProfileSaved('Profile details saved to your account.');
    } catch (err) {
      setProfileServerError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    if (savingPassword) return;

    const errs = {};
    if (!passwords.currentPassword) errs.currentPassword = 'Current password is required.';
    if (passwords.newPassword.length < 6) {
      errs.newPassword = 'New password must be at least 6 characters.';
    } else if (passwords.newPassword.length > 128) {
      errs.newPassword = 'New password cannot exceed 128 characters.';
    } else if (passwords.currentPassword && passwords.newPassword === passwords.currentPassword) {
      errs.newPassword = 'New password must be different from your current password.';
    }
    if (passwords.confirmPassword !== passwords.newPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(errs).length > 0) {
      setPasswordErrors(errs);
      setPasswordSaved('');
      setPasswordServerError('');
      return;
    }

    setPasswordErrors({});
    setPasswordServerError('');
    setPasswordSaved('');
    setSavingPassword(true);

    try {
      const res = await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
        confirmPassword: passwords.confirmPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordSaved(res?.message || 'Password updated successfully.');
    } catch (err) {
      setPasswordServerError(err?.message || 'Failed to update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  if (loadingProfile && !user) {
    return <LoadingSpinner label="Loading profile..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Manage your personal information, assigned role, and security preferences."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Summary Card */}
        <Card title="Account Identity">
          <div className="flex flex-col items-center text-center py-3">
            <div className="relative">
              {pendingAvatarPreview ? (
                <img
                  src={pendingAvatarPreview}
                  alt="Selected profile picture preview"
                  className="w-24 h-24 rounded-full object-cover border-2 border-[#5B5CE2] dark:border-[#818CF8] shadow-sm"
                />
              ) : user?.avatarUrl && !avatarBroken ? (
                <img
                  src={user.avatarUrl}
                  alt={profile.name || 'Profile avatar'}
                  onError={() => setAvatarBroken(true)}
                  className="w-24 h-24 rounded-full object-cover border border-[#E2E8F0] dark:border-[#263449] shadow-sm"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#5B5CE2] dark:bg-[#818CF8] text-white dark:text-[#0B1120] text-2xl font-bold flex items-center justify-center shadow-sm">
                  {getInitials(profile.name)}
                </div>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelected}
                className="hidden"
                aria-label="Select profile picture"
              />
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => avatarInputRef.current?.click()}
                title={user?.avatarUrl ? 'Replace profile photo' : 'Upload profile photo'}
                aria-label={user?.avatarUrl ? 'Replace profile photo' : 'Upload profile photo'}
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-white dark:bg-[#1B2940] border border-[#E2E8F0] dark:border-[#263449] text-[#475569] dark:text-[#CBD5E1] hover:text-[#5B5CE2] dark:hover:text-[#818CF8] shadow-sm flex items-center justify-center disabled:opacity-50"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {pendingAvatarFile ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    disabled={avatarBusy}
                    onClick={handleAvatarUploadConfirm}
                  >
                    {avatarBusy ? 'Uploading...' : 'Save Photo'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={avatarBusy}
                    onClick={clearPendingAvatar}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={avatarBusy}
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    {avatarBusy ? 'Working...' : user?.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                  </Button>
                  {user?.avatarUrl && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={avatarBusy}
                      onClick={handleAvatarRemove}
                      aria-label="Remove profile photo"
                      className="text-rose-600 dark:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      Remove
                    </Button>
                  )}
                </>
              )}
            </div>

            <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] mt-4">{profile.name}</h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">{profile.email}</p>
            <div className="mt-3">
              <Badge variant="primary">{profile.role}</Badge>
            </div>

            {avatarError && (
              <p
                role="alert"
                className="mt-4 w-full text-xs text-rose-700 dark:text-[#FB7185] bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg p-2.5"
              >
                {avatarError}
              </p>
            )}

            {avatarNotice && (
              <p
                role="status"
                className="mt-4 w-full text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-lg p-2.5"
              >
                {avatarNotice}
              </p>
            )}

            <dl className="w-full mt-6 pt-5 border-t border-[#EDF2F7] dark:border-[#263449] space-y-2.5 text-xs text-left">
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B] dark:text-[#94A3B8]">Department</dt>
                <dd className="font-medium text-[#1E293B] dark:text-[#F1F5F9]">{profile.department || 'Not set'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B] dark:text-[#94A3B8]">Location</dt>
                <dd className="font-medium text-[#1E293B] dark:text-[#F1F5F9]">{profile.location || 'Not set'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#64748B] dark:text-[#94A3B8]">Phone</dt>
                <dd className="font-medium text-[#1E293B] dark:text-[#F1F5F9]">{profile.phone || 'Not set'}</dd>
              </div>
            </dl>
          </div>
        </Card>

        {/* Right Forms */}
        <div className="lg:col-span-2 space-y-6">
          {/* Edit Profile Form */}
          <Card title="Edit Profile" subtitle="Update display name, contact info, and department">
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              {profileServerError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-[#FB7185]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{profileServerError}</span>
                </div>
              )}

              {profileSaved && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-[#34D399]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{profileSaved}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Full Name"
                  icon={User}
                  value={profile.name}
                  onChange={(e) => {
                    setProfile((prev) => ({ ...prev, name: e.target.value }));
                    setProfileSaved('');
                    setProfileServerError('');
                  }}
                  error={profileErrors.name}
                  required
                />
                <Input
                  label="Email Address"
                  type="email"
                  value={profile.email}
                  onChange={(e) => {
                    setProfile((prev) => ({ ...prev, email: e.target.value }));
                    setProfileSaved('');
                    setProfileServerError('');
                  }}
                  error={profileErrors.email}
                  required
                />
                <Input
                  label="Assigned Role"
                  value={profile.role}
                  disabled
                  helperText="Roles are managed by Administrators."
                />
                <Input
                  label="Phone Number"
                  value={profile.phone}
                  onChange={(e) => setProfile((prev) => ({ ...prev, phone: e.target.value }))}
                />
                <Input
                  label="Department"
                  value={profile.department}
                  onChange={(e) => setProfile((prev) => ({ ...prev, department: e.target.value }))}
                />
                <Input
                  label="Location"
                  value={profile.location}
                  onChange={(e) => setProfile((prev) => ({ ...prev, location: e.target.value }))}
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </Card>

          {/* Change Password Form */}
          <Card title="Change Password" subtitle="Update your account password securely">
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              {passwordServerError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-[#FB7185]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{passwordServerError}</span>
                </div>
              )}

              {passwordSaved && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-xs text-emerald-800 dark:text-[#34D399]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{passwordSaved}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Current Password"
                  type={showPasswords ? 'text' : 'password'}
                  icon={KeyRound}
                  value={passwords.currentPassword}
                  onChange={(e) =>
                    setPasswords((prev) => ({ ...prev, currentPassword: e.target.value }))
                  }
                  error={passwordErrors.currentPassword}
                  required
                />
                <Input
                  label="New Password"
                  type={showPasswords ? 'text' : 'password'}
                  value={passwords.newPassword}
                  onChange={(e) =>
                    setPasswords((prev) => ({ ...prev, newPassword: e.target.value }))
                  }
                  error={passwordErrors.newPassword}
                  required
                />
                <Input
                  label="Confirm Password"
                  type={showPasswords ? 'text' : 'password'}
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    setPasswords((prev) => ({ ...prev, confirmPassword: e.target.value }))
                  }
                  error={passwordErrors.confirmPassword}
                  required
                  rightElement={
                    <button
                      type="button"
                      onClick={() => setShowPasswords((prev) => !prev)}
                      aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                      className="text-[#94A3B8] hover:text-[#475569] dark:hover:text-[#CBD5E1] p-1"
                    >
                      {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  }
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="secondary" disabled={savingPassword}>
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
