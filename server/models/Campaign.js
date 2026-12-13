import mongoose from 'mongoose';

export const CAMPAIGN_TYPES = [
  'Account-Based Marketing',
  'Email Outreach',
  'Webinar Series',
  'LinkedIn Paid',
  'Content Syndication',
];

export const CAMPAIGN_STATUSES = ['Active', 'Scheduled', 'Completed', 'Paused'];

const performancePointSchema = new mongoose.Schema(
  {
    week: { type: String, required: true, trim: true },
    enquiries: { type: Number, default: 0, min: 0 },
    conversions: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const campaignSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Campaign name is required'],
      trim: true,
      maxlength: [160, 'Campaign name cannot exceed 160 characters'],
    },
    type: {
      type: String,
      enum: CAMPAIGN_TYPES,
      required: [true, 'Campaign type is required'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
      default: '',
    },
    targetIndustry: {
      type: String,
      required: [true, 'Target industry is required'],
      trim: true,
    },
    targetLocation: {
      type: String,
      required: [true, 'Target location is required'],
      trim: true,
    },
    minIntentScore: {
      type: Number,
      min: [0, 'Minimum intent score cannot be below 0'],
      max: [100, 'Minimum intent score cannot exceed 100'],
      default: 60,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
      validate: {
        validator(value) {
          return !this.startDate || value >= this.startDate;
        },
        message: 'End date must be on or after start date',
      },
    },
    status: {
      type: String,
      enum: CAMPAIGN_STATUSES,
      default: 'Active',
      required: true,
    },
    targetedCompanies: { type: Number, min: 0, default: 0 },
    targetedContacts: { type: Number, min: 0, default: 0 },
    enquiries: { type: Number, min: 0, default: 0 },
    convertedLeads: { type: Number, min: 0, default: 0 },
    budget: { type: Number, min: 0, default: 0 },
    performanceSeries: {
      type: [performancePointSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'campaigns',
  }
);

campaignSchema.index({ status: 1, type: 1 });
campaignSchema.index({ targetIndustry: 1 });

const Campaign = mongoose.model('Campaign', campaignSchema);
export default Campaign;
