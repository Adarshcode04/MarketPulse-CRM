import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const USER_ROLES = [
  'Admin',
  'Sales Manager',
  'Sales Representative',
  'Marketing Manager',
];

export const SELF_REGISTER_ROLES = [
  'Sales Manager',
  'Sales Representative',
  'Marketing Manager',
];

export const USER_STATUSES = ['Active', 'Inactive', 'Pending'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'Sales Representative',
      required: true,
    },
    status: {
      type: String,
      enum: USER_STATUSES,
      default: 'Active',
      required: true,
    },
    department: {
      type: String,
      trim: true,
      default: 'Revenue Team',
      maxlength: [100, 'Department cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
    },
    avatarPublicId: {
      type: String,
      trim: true,
      select: false,
      default: '',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
      default: null,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'users',
  }
);

userSchema.index({ role: 1, status: 1 });

// Hash password automatically before saving when modified
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(env.bcryptSaltRounds);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare candidate plain-text password with stored bcrypt hash
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(String(candidatePassword || ''), this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
