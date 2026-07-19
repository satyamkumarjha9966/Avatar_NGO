export type MeetingStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';

export type MeetingDecisionStatus = 'approved' | 'deferred' | 'rejected';

export type MeetingActionItemStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';

export interface MeetingAttendee {
  name: string;
  email?: string;
  role?: string;
}

export interface Meeting {
  id: string;
  title: string;
  date: string;
  location?: string;
  status: MeetingStatus;
  attendees: MeetingAttendee[];
  isRestricted: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingAgenda {
  id: string;
  meetingId: string;
  title: string;
  description?: string;
  sortOrder: number;
  durationMinutes?: number;
  presenter?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingMinute {
  id: string;
  meetingId: string;
  content: string;
  recordedBy?: string;
  recordedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingDecision {
  id: string;
  meetingId: string;
  title: string;
  description?: string;
  decidedAt: string;
  status: MeetingDecisionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingActionItem {
  id: string;
  meetingId: string;
  title: string;
  description?: string;
  assignedTo?: string;
  dueDate?: string;
  status: MeetingActionItemStatus;
  createdAt: string;
  updatedAt: string;
}

export interface GovernanceDocument {
  id: string;
  title: string;
  documentType: string;
  description?: string;
  fileUrl?: string;
  fileName?: string;
  isRestricted: boolean;
  meetingId?: string;
  uploadedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingDetail extends Meeting {
  agenda: MeetingAgenda[];
  minutes: MeetingMinute[];
  decisions: MeetingDecision[];
  actionItems: MeetingActionItem[];
}
