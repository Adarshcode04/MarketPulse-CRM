import mongoose from 'mongoose';

export const COMPANY_INDUSTRIES = [
  'Cloud Software',
  'FinTech',
  'HealthTech',
  'Cybersecurity',
  'Logistics & Supply Chain',
  'E-Commerce & Retail',
  'Manufacturing',
  'Clean Energy',
  'Other',
];

export const COMPANY_SIZES = ['Startup', 'Mid-Market', 'Enterprise'];
export const COMPANY_STATUSES = ['Active', 'Target Account', 'Prospect', 'Inactive'];

const intentBreakdownItemSchema = new mongoose.Schema(
  {
    signal: { type: String, required: true, trim: true },
    score: { type: Number, required: true, min: 0 },
    maxScore: { type: Number, required: true, min: 1 },
    detail: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [150, 'Company name cannot exceed 150 characters'],
    },
    website: {
      type: String,
      required: [true, 'Website URL is required'],
      trim: true,
    },
    industry: {
      type: String,
      required: [true, 'Industry is required'],
      enum: COMPANY_INDUSTRIES,
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
    },
    employeeCount: {
      type: Number,
      required: [true, 'Employee count is required'],
      min: [1, 'Employee count must be at least 1'],
    },
    annualRevenue: {
      type: Number,
      required: [true, 'Annual revenue is required'],
      min: [0, 'Annual revenue cannot be negative'],
    },
    companySize: {
      type: String,
      enum: COMPANY_SIZES,
      default: 'Mid-Market',
      required: true,
    },
    accountStatus: {
      type: String,
      enum: COMPANY_STATUSES,
      default: 'Prospect',
      required: true,
    },
    intentScore: {
      type: Number,
      min: [0, 'Intent score cannot be below 0'],
      max: [100, 'Intent score cannot exceed 100'],
      default: 0,
    },
    intentTrend: {
      type: String,
      trim: true,
      default: '0%',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    intentBreakdown: {
      type: [intentBreakdownItemSchema],
      default: [],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'companies',
  }
);

companySchema.index({ name: 1 });
companySchema.index({ industry: 1, accountStatus: 1 });
companySchema.index({ intentScore: -1 });
companySchema.index({ owner: 1 });

const Company = mongoose.model('Company', companySchema);
export default Company;
