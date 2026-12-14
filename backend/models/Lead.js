import mongoose from 'mongoose';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LEAD_STAGES = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal',
  'Negotiation',
  'Converted',
  'Lost',
];

export const LEAD_PRIORITIES = ['High', 'Medium', 'Low'];

export const LEAD_SOURCES = [
  'Website Demo',
  'ABM Campaign',
  'Webinar',
  'Partner Referral',
  'Content Download',
  'LinkedIn Ads',
  'Other',
];

const leadSchema = new mongoose.Schema(
  {
    leadName: {
      type: String,
      required: [true, 'Lead name is required'],
      trim: true,
      maxlength: [160, 'Lead name cannot exceed 160 characters'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Associated company is required'],
    },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      required: [true, 'Associated contact is required'],
    },
    email: {
      type: String,
      required: [true, 'Contact email is required'],
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    assignedRep: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      default: null,
    },
    source: {
      type: String,
      enum: LEAD_SOURCES,
      default: 'Website Demo',
      required: true,
    },
    status: {
      type: String,
      enum: LEAD_STAGES,
      default: 'New',
      required: true,
    },
    priority: {
      type: String,
      enum: LEAD_PRIORITIES,
      default: 'Medium',
      required: true,
    },
    estimatedValue: {
      type: Number,
      min: [0, 'Estimated value cannot be negative'],
      default: 0,
    },
  },
  {
    timestamps: true,
    collection: 'leads',
  }
);

leadSchema.index({ status: 1, priority: 1 });
leadSchema.index({ company: 1 });
leadSchema.index({ assignedRep: 1 });
leadSchema.index({ campaign: 1 });

const Lead = mongoose.model('Lead', leadSchema);
export default Lead;
