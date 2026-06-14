import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ILead extends Document {
  name: string;
  email: string;
  phone: string;
  company: string;
  status: 'new' | 'contacted' | 'qualified' | 'proposal_sent' | 'won' | 'lost';
  value: number;
  source: string;
  notes: string;
  assignedTo: Types.ObjectId;
  client?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILead>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  phone: { type: String, default: '' },
  company: { type: String, default: '' },
  status: { 
    type: String, 
    enum: ['new', 'contacted', 'qualified', 'proposal_sent', 'won', 'lost'], 
    default: 'new' 
  },
  value: { type: Number, default: 0 },
  source: { type: String, default: '' },
  notes: { type: String, default: '' },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  client: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
}, {
  timestamps: true,
  toJSON: {
    transform: function(_doc, ret) {
      ret._id = ret._id.toString();
      if (ret.assignedTo && typeof ret.assignedTo !== 'string') ret.assignedTo = ret.assignedTo.toString();
      if (ret.client && typeof ret.client !== 'string') ret.client = ret.client.toString();
      delete ret.__v;
      return ret;
    }
  }
});

LeadSchema.index({ assignedTo: 1 });
LeadSchema.index({ status: 1 });
LeadSchema.index({ client: 1 });

const Lead = mongoose.models.Lead || mongoose.model<ILead>('Lead', LeadSchema);

export default Lead;
