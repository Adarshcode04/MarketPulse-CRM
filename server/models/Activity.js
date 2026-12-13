import mongoose from 'mongoose';

export const ACTIVITY_TYPES = [
  'Pricing View',
  'Demo Request',
  'Page Visit',
  'Whitepaper Download',
  'Webinar Attendance',
  'Email Click',
];

const activitySchema = new mongoose.Schema(
  {
    activityType: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: [true, 'Activity type is required'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: [true, 'Associated company is required'],
    },
    contact: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contact',
      default: null,
    },
    visitorName: {
      type: String,
      required: [true, 'Visitor label is required'],
      trim: true,
    },
    visitedPage: {
      type: String,
      required: [true, 'Visited page path is required'],
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
    },
    sessionDuration: {
      type: String,
      trim: true,
      default: '00m 00s',
    },
    device: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    sessionId: {
      type: String,
      required: [true, 'Session ID is required'],
      trim: true,
    },
    intentImpact: {
      type: String,
      enum: ['High', 'Medium', 'Low'],
      default: 'Medium',
    },
  },
  {
    timestamps: true,
    collection: 'activities',
  }
);

activitySchema.index({ company: 1, timestamp: -1 });
activitySchema.index({ activityType: 1, intentImpact: 1 });
activitySchema.index({ sessionId: 1 });

const Activity = mongoose.model('Activity', activitySchema);
export default Activity;
