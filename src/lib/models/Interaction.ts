import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IInteraction extends Document {
  type: string;
  note: string;
  date: Date;
  client: Types.ObjectId;
}

const InteractionSchema = new Schema<IInteraction>({
  type: { type: String, required: true },
  note: { type: String, required: true },
  date: { type: Date, default: Date.now },
  client: { type: Schema.Types.ObjectId, ref: 'Client', required: true },
}, {
  timestamps: true,
  toJSON: {
    transform: function(_doc, ret) {
      ret._id = ret._id.toString();
      if (ret.client && typeof ret.client !== 'string') ret.client = ret.client.toString();
      delete ret.__v;
      return ret;
    }
  }
});

InteractionSchema.index({ client: 1 });

const Interaction = mongoose.models.Interaction || mongoose.model<IInteraction>('Interaction', InteractionSchema);

export default Interaction;
