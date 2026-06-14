import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ITask extends Document {
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  dueDate?: Date;
  assignedTo: Types.ObjectId;
  lead?: Types.ObjectId;
  client?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema = new Schema<ITask>({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  status: { 
    type: String, 
    enum: ['pending', 'in_progress', 'completed'], 
    default: 'pending' 
  },
  priority: { 
    type: String, 
    enum: ['low', 'medium', 'high'], 
    default: 'medium' 
  },
  dueDate: { type: Date, default: null },
  assignedTo: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  lead: { type: Schema.Types.ObjectId, ref: 'Lead', default: null },
  client: { type: Schema.Types.ObjectId, ref: 'Client', default: null },
}, {
  timestamps: true,
  toJSON: {
    transform: function(_doc, ret) {
      ret._id = ret._id.toString();
      if (ret.assignedTo && typeof ret.assignedTo !== 'string') ret.assignedTo = ret.assignedTo.toString();
      if (ret.lead && typeof ret.lead !== 'string') ret.lead = ret.lead.toString();
      if (ret.client && typeof ret.client !== 'string') ret.client = ret.client.toString();
      delete ret.__v;
      return ret;
    }
  }
});

TaskSchema.index({ assignedTo: 1 });
TaskSchema.index({ status: 1 });

const Task = mongoose.models.Task || mongoose.model<ITask>('Task', TaskSchema);

export default Task;
