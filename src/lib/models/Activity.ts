import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IActivity extends Document {
  type: string;
  description: string;
  user: Types.ObjectId;
  lead?: Types.ObjectId;
  client?: Types.ObjectId;
  task?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ActivitySchema = new Schema<IActivity>({
  type: { type: String, required: true },
  description: { type: String, required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  lead: { type: Schema.Types.ObjectId, ref: 'Lead', default: null },
  client: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
  task: { type: Schema.Types.ObjectId, ref: 'Task', default: null },
}, {
  timestamps: true,
  toJSON: {
    transform: function(_doc, ret) {
      ret._id = ret._id.toString();
      if (ret.user && typeof ret.user !== 'string') ret.user = ret.user.toString();
      if (ret.lead && typeof ret.lead !== 'string') ret.lead = ret.lead.toString();
      if (ret.client && typeof ret.client !== 'string') ret.client = ret.client.toString();
      if (ret.task && typeof ret.task !== 'string') ret.task = ret.task.toString();
      delete ret.__v;
      return ret;
    }
  }
});

ActivitySchema.index({ user: 1 });
ActivitySchema.index({ createdAt: -1 });

const Activity = mongoose.models.Activity || mongoose.model<IActivity>('Activity', ActivitySchema);

export default Activity;
