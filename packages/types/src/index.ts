/**
 * Global TypeScript definitions for Eduverse Code.
 * Extended in Section 2 (Database) with Prisma-generated types.
 */

export type Tier = "FREE" | "BASIC" | "PREMIUM" | "ENTERPRISE";
export type Status = "ACTIVE" | "SUSPENDED" | "ARCHIVED";
export type UserStatus = "ACTIVE" | "PENDING" | "SUSPENDED" | "ARCHIVED";
export type EnrollmentStatus = "ACTIVE" | "TRANSFERRED" | "WITHDRAWN" | "GRADUATED";
export type ProjectType = "SCRATCH" | "BLOCKLY" | "PYTHON" | "JAVASCRIPT" | "JAVA" | "CPP" | "ROBOTICS";
export type Visibility = "PRIVATE" | "CLASS" | "GRADE" | "SCHOOL" | "DISTRICT" | "PUBLIC";
export type ProjectStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type AssignmentType = "PROJECT" | "CODING_CHALLENGE" | "QUIZ" | "PEER_REVIEW";
export type SubmissionStatus = "PENDING" | "SUBMITTED" | "GRADED" | "RETURNED" | "LATE";
export type CompetitionType = "CODE_GOLF" | "GAME_JAM" | "HACKATHON" | "ALGORITHM_BATTLE";
export type CompetitionScope = "CLASS" | "GRADE" | "SCHOOL" | "DISTRICT" | "GLOBAL";
export type CompetitionStatus = "DRAFT" | "OPEN" | "IN_PROGRESS" | "JUDGING" | "CLOSED";

export interface UserProfile {
  firstName: string;
  lastName: string;
  avatar?: string;
  dateOfBirth?: string;
  username?: string;
}

export interface PaginationInput {
  first?: number;
  after?: string;
  last?: number;
  before?: string;
}

export interface Permission {
  resource: string;
  actions: string[];
  scope: string;
  conditions?: Record<string, unknown>;
}
