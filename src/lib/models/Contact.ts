// src/lib/models/Contact.ts
import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IContact extends Document {
  name: string
  phone: string
  email?: string
  company?: string
  tags: string[]
  notes?: string
  tenantId: mongoose.Types.ObjectId
  createdAt: Date
}

const ContactSchema = new Schema<IContact>(
  {
    name:     { type: String, required: true },
    phone:    { type: String, required: true },
    email:    { type: String },
    company:  { type: String },
    tags:     [{ type: String }],
    notes:    { type: String },
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
  },
  { timestamps: true }
)

ContactSchema.index({ phone: 1, tenantId: 1 }, { unique: true })

export const Contact: Model<IContact> =
  mongoose.models.Contact || mongoose.model<IContact>('Contact', ContactSchema)
