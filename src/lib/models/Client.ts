import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IClient extends Document {
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  managedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ClientSchema = new Schema<IClient>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true },
  phone: { type: String, default: '' },
  company: { type: String, default: '' },
  address: { type: String, default: '' },
  managedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, {
  timestamps: true,
  toJSON: {
    transform: function(_doc, ret) {
      ret._id = ret._id.toString();
      if (ret.managedBy && typeof ret.managedBy !== 'string') ret.managedBy = ret.managedBy.toString();
      delete ret.__v;
      return ret;
    }
  }
});

ClientSchema.index({ managedBy: 1 });

const Client = mongoose.models.Client || mongoose.model<IClient>('Client', ClientSchema);

export default Client;
