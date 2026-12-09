export type UserRole = 'student' | 'parent' | 'admin';

export type StudyTrack =
  | '1º Ano EM'
  | '2º Ano EM'
  | '3º Ano EM / Pré-Vestibular'
  | 'Ensino Técnico (ETEC/IF/SENAI)';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studyTrack?: StudyTrack;
  isMinor: boolean;
  guardianEmail?: string;
  guardianApproved: boolean;
  tutorModeEnabled: boolean;
  tutorLockedByParent: boolean;
  planId: string;
  quotaRemaining: number;
  quotaUsed: number;
  createdAt: string;
}

export interface EssayTopic {
  id: string;
  title: string;
  axis: string;
  yearTag: string;
  promptCommand: string;
  motivators: string[];
  isCustom?: boolean;
}

export interface EssayCompetencyScore {
  competency: 'C1' | 'C2' | 'C3' | 'C4' | 'C5';
  title: string;
  score: number; // 0 to 200
  strengths: string;
  deviations: string;
  actionStep: string;
}

export interface EssayCorrectionResult {
  totalScore: number; // 0 to 1000
  generalFeedback: string;
  competencies: EssayCompetencyScore[];
  strengths: string[];
  deviations: string[];
  improvementPlan: string[];
  tutorQuestions?: string[];
}

export interface EssayRecord {
  id: string;
  userId: string;
  topicId: string;
  topicTitle: string;
  title: string;
  content: string;
  wordCount: number;
  lineCount: number;
  correction?: EssayCorrectionResult;
  tutorModeUsed: boolean;
  createdAt: string;
  updatedAt: string;
}

export type WorkFormat =
  | 'trabalho_escolar'
  | 'relatorio_tecnico'
  | 'feira_ciencias'
  | 'resumo_critico';

export interface SchoolWorkSection {
  id: string;
  number: string;
  title: string;
  content: string;
  guidingPrompt: string;
}

export interface SchoolWorkProject {
  id: string;
  userId: string;
  format: WorkFormat;
  gradeOrCourse: string;
  subject: string;
  institution: string;
  authorName: string;
  cityYear: string;
  title: string;
  subtitle: string;
  sections: SchoolWorkSection[];
  references: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SeminarSpeakerTurn {
  id: string;
  speaker: string;
  role: string;
  minutes: number;
  speechScript: string;
  keyCue: string;
}

export interface SeminarSlide {
  slideNumber: number;
  title: string;
  bullets: string[];
  visualTip: string;
}

export interface SeminarProject {
  id: string;
  userId: string;
  title: string;
  subject: string;
  totalMinutes: number;
  groupSize: number;
  turns: SeminarSpeakerTurn[];
  slides: SeminarSlide[];
  createdAt: string;
}

export interface TutorHistoryEntry {
  id: string;
  userId: string;
  module: 'redacao' | 'trabalho';
  contextTitle: string;
  studentDraft: string;
  aiGuidance: string;
  tutorModeActive: boolean;
  createdAt: string;
}

export interface CommercialPlan {
  id: string;
  name: string;
  audience: string;
  priceCents: number;
  billingLabel: string;
  quotaCredits: number;
  description: string;
  features: string[];
  active: boolean;
}

export interface VoucherCode {
  id: string;
  code: string;
  planId: string;
  quotaBonus: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

export interface AdminSettings {
  whatsappNumber: string;
  pixKey: string;
  pixReceiverName: string;
  externalPaymentUrl: string;
  externalPaymentLabel: string;
  supportNote: string;
}

export interface PublicAppConfig {
  plans: CommercialPlan[];
  paymentSettings: AdminSettings;
}

export interface DependentOverview {
  student: UserAccount;
  essays: EssayRecord[];
  works: SchoolWorkProject[];
  tutorHistory: TutorHistoryEntry[];
}
