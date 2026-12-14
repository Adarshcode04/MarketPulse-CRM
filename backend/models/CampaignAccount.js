import mongoose from 'mongoose';

/**
 * Join collection linking Campaigns and Companies (many-to-many).
 * Tracks per-account enrollment status and engagement inside a campaign
 * without storing unbounded company arrays inside the Campaign document.
 */
const campaignAccountSchema = new mongoose.Schema(
  {
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Campaign',
      required: [true, 'Campaign reference is required'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Company reference is required'],
    },
    engagementStatus: {
      type: String,
      enum: ['Targeted', 'Engaged', 'Enquired', 'Converted', 'Opted Out'],
      default: 'Targeted',
      required: true,
    },
    intentScoreAtEnrollment: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    touchesCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    enrolledAt: {
      type: Date,
      default: Date.now,
    },
    enrolledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'campaign_accounts',
  }
);

campaignAccountSchema.index({ campaign: 1, company: 1 }, { unique: true });
campaignAccountSchema.index({ company: 1 });

const CampaignAccount = mongoose.model('CampaignAccount', campaignAccountSchema);
export default CampaignAccount;
