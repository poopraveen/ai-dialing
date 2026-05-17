// src/types/index.ts

export type Plan = 'STARTER' | 'PRO' | 'ENTERPRISE'
export type TenantStatus = 'ACTIVE' | 'SUSPENDED' | 'TRIAL'
export type UserRole = 'OWNER' | 'ADMIN' | 'AGENT'
export type CallStatus = 'QUEUED' | 'RINGING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'NO_ANSWER' | 'BUSY'
export type CallDirection = 'INBOUND' | 'OUTBOUND'
export type CampaignStatus = 'DRAFT' | 'SCHEDULED' | 'RUNNING' | 'PAUSED' | 'COMPLETED'

export interface Tenant {
  id: string
  name: string
  slug: string
  logoUrl?: string
  plan: Plan
  status: TenantStatus
  twilioPhone?: string
  systemPrompt?: string
  minutesUsed: number
  minutesLimit: number
  createdAt: string
}

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  tenantId: string
  tenant?: Tenant
}

export interface Contact {
  id: string
  name: string
  phone: string
  email?: string
  company?: string
  tags: string[]
  notes?: string
  tenantId: string
  createdAt: string
}

export interface Call {
  id: string
  callSid?: string
  direction: CallDirection
  status: CallStatus
  fromNumber: string
  toNumber: string
  contactName?: string
  duration?: number
  transcript?: string
  summary?: string
  aiContext?: string
  recordingUrl?: string
  cost?: number
  tenantId: string
  contactId?: string
  campaignId?: string
  contact?: Contact
  startedAt?: string
  endedAt?: string
  createdAt: string
}

export interface Campaign {
  id: string
  name: string
  description?: string
  status: CampaignStatus
  script?: string
  scheduledAt?: string
  tenantId: string
  createdAt: string
  _count?: { contacts: number; calls: number }
}

export interface DashboardStats {
  totalCalls: number
  activeCalls: number
  completedToday: number
  minutesUsed: number
  minutesLimit: number
  successRate: number
  avgDuration: number
  totalContacts: number
}

export interface OnboardingData {
  // Step 1 - Company
  companyName: string
  companySlug: string
  industry: string
  // Step 2 - Owner Account
  ownerName: string
  ownerEmail: string
  password: string
  // Step 3 - Twilio
  twilioSid: string
  twilioToken: string
  twilioPhone: string
  // Step 4 - AI Config
  openaiKey: string
  systemPrompt: string
  aiVoice: string
  // Step 5 - Plan
  plan: Plan
}
