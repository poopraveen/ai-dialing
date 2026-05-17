// src/lib/models/Campaign.ts
import mongoose, { Schema, Document, Model } from 'mongoose'

export interface ICampaign extends Document {
  name: string
  description?: string
  status: 'DRAFT' | 'SCHEDULED' | 'RUNNING' | 'PAUSED' | 'COMPLETED'
  script?: string
  scheduledAt?: Date
  tenantId: mongoose.Types.ObjectId
  contactIds: mongoose.Types.ObjectId[]
  createdAt: Date
  updatedAt: Date
}

const CampaignSchema = new Schema<ICampaign>(
  {
    name:        { type: String, required: true },
    description: { type: String },
    status:      { type: String, enum: ['DRAFT','SCHEDULED','RUNNING','PAUSED','COMPLETED'], default: 'DRAFT' },
    script:      { type: String },
    scheduledAt: { type: Date },
    tenantId:    { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    contactIds:  [{ type: Schema.Types.ObjectId, ref: 'Contact' }],
  },
  { timestamps: true }
)

export const Campaign: Model<ICampaign> =
  mongoose.models.Campaign || mongoose.model<ICampaign>('Campaign', CampaignSchema)
