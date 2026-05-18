// src/lib/models/Tenant.ts
import mongoose, { Schema, Document, Model } from 'mongoose'

export interface ITenant extends Document {
  name: string
  slug: string
  logoUrl?: string
  plan: 'STARTER' | 'PRO' | 'ENTERPRISE'
  status: 'ACTIVE' | 'SUSPENDED' | 'TRIAL'
  // Twilio
  twilioSid?: string
  twilioToken?: string
  twilioPhone?: string
  twilioVoice?: string
  connectApiKey?: string
  // AI
  openaiKey?: string
  deepgramKey?: string
  elevenlabsKey?: string
  elevenlabsVoice?: string
  systemPrompt?: string
  // Usage
  minutesUsed: number
  minutesLimit: number
  createdAt: Date
  updatedAt: Date
}

const TenantSchema = new Schema<ITenant>(
  {
    name:          { type: String, required: true },
    slug:          { type: String, required: true, unique: true, lowercase: true },
    logoUrl:       { type: String },
    plan:          { type: String, enum: ['STARTER', 'PRO', 'ENTERPRISE'], default: 'STARTER' },
    status:        { type: String, enum: ['ACTIVE', 'SUSPENDED', 'TRIAL'], default: 'TRIAL' },
    twilioSid:     { type: String },
    twilioToken:   { type: String },
    twilioPhone:   { type: String },
    twilioVoice:   { type: String, default: 'Polly.Joanna' },
    connectApiKey: { type: String },
    openaiKey:     { type: String },
    deepgramKey:   { type: String },
    elevenlabsKey: { type: String },
    elevenlabsVoice: { type: String, default: 'alloy' },
    systemPrompt:  { type: String },
    minutesUsed:   { type: Number, default: 0 },
    minutesLimit:  { type: Number, default: 1000 },
  },
  { timestamps: true }
)

export const Tenant: Model<ITenant> =
  mongoose.models.Tenant || mongoose.model<ITenant>('Tenant', TenantSchema)
