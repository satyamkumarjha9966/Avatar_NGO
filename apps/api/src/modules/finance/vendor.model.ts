import { Schema, model, type Document } from 'mongoose';

export interface IVendor extends Document {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  pan?: string;
  gstin?: string;
  address?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const vendorSchema = new Schema<IVendor>(
  {
    name: { type: String, required: true, index: true },
    contactPerson: String,
    email: String,
    phone: String,
    pan: String,
    gstin: String,
    address: String,
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const VendorModel = model<IVendor>('Vendor', vendorSchema);
