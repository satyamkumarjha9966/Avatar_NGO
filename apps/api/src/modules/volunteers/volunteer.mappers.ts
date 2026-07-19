import type { IVolunteerApplication } from './volunteer-application.model.js';
import type { IVolunteer } from './volunteer.model.js';
import type { IVolunteerOpportunity } from './volunteer-opportunity.model.js';
import type { IVolunteerAssignment } from './volunteer-assignment.model.js';
import type { IVolunteerAttendance } from './volunteer-attendance.model.js';
import type {
  VolunteerApplication,
  Volunteer,
  VolunteerOpportunity,
  VolunteerAssignment,
  VolunteerAttendance,
} from '@avataar/shared-types';

function formatDate(d: Date): string {
  return d.toISOString().split('T')[0]!;
}

function formatDateTime(d: Date): string {
  return d.toISOString();
}

export function toApplicationDto(doc: IVolunteerApplication): VolunteerApplication {
  return {
    id: doc._id.toString(),
    applicationNumber: doc.applicationNumber,
    userId: doc.userId?.toString(),
    status: doc.status,
    personalInfo: {
      ...doc.personalInfo,
      dateOfBirth: formatDate(doc.personalInfo.dateOfBirth),
    },
    emergencyContact: doc.emergencyContact,
    skills: doc.skills,
    availability: doc.availability,
    motivation: doc.motivation,
    consentGiven: doc.consentGiven,
    declarationAccepted: doc.declarationAccepted,
    adminNotes: doc.adminNotes.map((n) => ({
      note: n.note,
      authorId: n.authorId.toString(),
      createdAt: formatDateTime(n.createdAt),
    })),
    statusHistory: doc.statusHistory.map((h) => ({
      status: h.status,
      note: h.note,
      actorId: h.actorId?.toString(),
      createdAt: formatDateTime(h.createdAt),
    })),
    volunteerId: doc.volunteerId?.toString(),
    submittedAt: doc.submittedAt?.toISOString(),
    reviewedAt: doc.reviewedAt?.toISOString(),
    approvedAt: doc.approvedAt?.toISOString(),
    rejectedAt: doc.rejectedAt?.toISOString(),
    rejectionReason: doc.rejectionReason,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toVolunteerDto(doc: IVolunteer): Volunteer {
  return {
    id: doc._id.toString(),
    volunteerNumber: doc.volunteerNumber,
    userId: doc.userId.toString(),
    applicationId: doc.applicationId.toString(),
    status: doc.status,
    personalInfo: {
      ...doc.personalInfo,
      dateOfBirth: formatDate(doc.personalInfo.dateOfBirth),
    },
    skills: doc.skills,
    availability: doc.availability,
    totalHoursLogged: doc.totalHoursLogged,
    joinedAt: doc.joinedAt.toISOString(),
    statusHistory: doc.statusHistory.map((h) => ({
      status: h.status,
      note: h.note,
      actorId: h.actorId?.toString(),
      createdAt: formatDateTime(h.createdAt),
    })),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toOpportunityDto(doc: IVolunteerOpportunity): VolunteerOpportunity {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    location: doc.location,
    startDate: formatDate(doc.startDate),
    endDate: formatDate(doc.endDate),
    slots: doc.slots,
    assignedCount: doc.assignedCount,
    skillsRequired: doc.skillsRequired,
    status: doc.status,
    createdBy: doc.createdBy.toString(),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toAssignmentDto(
  doc: IVolunteerAssignment,
  opportunity?: IVolunteerOpportunity,
  volunteer?: IVolunteer,
): VolunteerAssignment {
  return {
    id: doc._id.toString(),
    opportunityId: doc.opportunityId.toString(),
    volunteerId: doc.volunteerId.toString(),
    status: doc.status,
    assignedBy: doc.assignedBy.toString(),
    assignedAt: doc.assignedAt.toISOString(),
    notes: doc.notes,
    opportunity: opportunity ? toOpportunityDto(opportunity) : undefined,
    volunteer: volunteer ? toVolunteerDto(volunteer) : undefined,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toAttendanceDto(doc: IVolunteerAttendance): VolunteerAttendance {
  return {
    id: doc._id.toString(),
    assignmentId: doc.assignmentId.toString(),
    opportunityId: doc.opportunityId.toString(),
    volunteerId: doc.volunteerId.toString(),
    date: formatDate(doc.date),
    checkInTime: doc.checkInTime,
    checkOutTime: doc.checkOutTime,
    hoursLogged: doc.hoursLogged,
    status: doc.status,
    recordedBy: doc.recordedBy.toString(),
    notes: doc.notes,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
