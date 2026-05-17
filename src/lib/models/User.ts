// src/lib/models/User.ts
import mongoose, { Schema, Document, Model } from 'mongoose'

export interface IUser extends Document {
  name: string
  email: string
  password: string
  role: 'OWNER' | 'ADMIN' | 'AGENT'
  tenantId: mongoose.Types.ObjectId
  createdAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    name:     { type: String, required: true },
    email:    { type: String, required: true },
    password: { type: String, required: true },
    role:     { type: String, enum: ['OWNER', 'ADMIN', 'AGENT'], default: 'AGENT' },
    tenantId: { type: Schema.Types.ObjectId, ref: 'Tenant', required: true },
  },
  { timestamps: true }
)

// Unique email per tenant
UserSchema.index({ email: 1, tenantId: 1 }, { unique: true })

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema)
