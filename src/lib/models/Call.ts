// src/lib/models/Call.ts
import mongoose, { Schema, Document, Model } from 'mongoose'

export interface ICall extends Document {
  callSid?: string
  direction: 'INBOUND' | 'OUTBOUND'
  status: 'QUEUED' | 'RINGING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'NO_ANSWER' | 'BUSY'
  fromNumber: string
  toNumber: string
  contactName?: string
  aiContext?: string       // per-call script / "Context for AI" from dial modal
  duration?: number        // seconds
  transcript?: string
  summary?: string
  recordingUrl?: string
  cost?: number
  tenantId: mongoose.Types.ObjectId
  contactId?: mongoose.Types.ObjectId
  campaignId?: mongoose.Types.ObjectId
  startedAt?: Date
  endedAt?: Date
  createdAt: Date
}

const CallSchema = new Schema<ICall>(
  {
    callSid:     { type: String, sparse: true },
    direction:   { type: String, enum: ['INBOUND', 'OUTBOUND'], default: 'OUTBOUND' },
    status:      { type: String, enum: ['QUEUED','RINGING','IN_PROGRESS','COMPLETED','FAILED','NO_ANSWER','BUSY'], default: 'QUEUED' },
    fromNumber:  { type: String, required: true },
    toNumber:    { type: String, required: true },
    contactName: { type: String },
    aiContext:   { type: String },
    duration:    { type: Number },
    transcript:  { type: String },
    summary:     { type: String },
    recordingUrl:{ type: String },
    cost:        { type: Number },
    tenantId:    { type: Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },
    contactId:   { type: Schema.Types.ObjectId, ref: 'Contact' },
    campaignId:  { type: Schema.Types.ObjectId, ref: 'Campaign' },
    startedAt:   { type: Date },
    endedAt:     { type: Date },
  },
  { timestamps: true }
)

export const Call: Model<ICall> =
  mongoose.models.Call || mongoose.model<ICall>('Call', CallSchema)
