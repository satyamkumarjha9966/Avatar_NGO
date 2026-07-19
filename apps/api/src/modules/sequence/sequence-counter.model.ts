import { Schema, model, type Document } from 'mongoose';

export interface ISequenceCounter extends Document {
  key: string;
  value: number;
  updatedAt: Date;
}

const sequenceCounterSchema = new Schema<ISequenceCounter>(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Number, required: true, default: 0 },
  },
  { timestamps: { createdAt: false, updatedAt: true } },
);

export const SequenceCounterModel = model<ISequenceCounter>('SequenceCounter', sequenceCounterSchema);
