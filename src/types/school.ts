export enum SectionId {
  WESTERN = 'western',
  HADDA_FRI_SUN = 'hadda_fri_sun',
  HADDA_SAT_WED = 'hadda_sat_wed',
}

export enum AcademicTerm {
  FIRST = 'First Term',
  SECOND = 'Second Term',
  THIRD = 'Third Term',
}

export enum PaymentMethod {
  CASH = 'cash',
  BANK_TRANSFER = 'bank_transfer',
  POS = 'pos',
  CHEQUE = 'cheque',
}

export enum PaymentStatus {
  PAID = 'paid',
  PARTIAL = 'partial',
  UNPAID = 'unpaid',
}

export enum UserRole {
  ADMIN = 'admin',
  SECRETARY = 'secretary',
  BURSAR = 'bursar',
  PENDING = 'pending',
}

export type Gender = 'male' | 'female';
export type AccountStatus = 'active' | 'suspended' | 'pending';
export type BursarStatus = 'active' | 'suspended';
export type AssignedSection = SectionId | 'all' | 'none';

export interface StaffAccountDirectoryEntry {
  username: string;
  email: string;
  displayName: string;
  role: UserRole;
  section: AssignedSection;
  label: string;
}

export const SCHOOL_IDENTITY = {
  arabicName: 'مركز عثمان بن عفان الإسلامي',
  englishName: 'Markaz Uthman Bin Affan Al-Islami',
  address: 'ER 9 Makama Road, Unguwar Kanawa, Kaduna',
  bootstrappedAdminEmail: 'bichitech2@gmail.com',
  bootstrappedSecretaryEmail: 'goggobashir75@gmail.com',
  emblemPath: '/src/assets/images/school_emblem_1798114005927.jpg',
  campusPath: '/src/assets/images/login_campus_banner_1798114008262.jpg',
  sealPath: '/src/assets/images/receipt_seal_1798114006761.jpg',
};

// Non-secret username-to-email directory for Firebase Authentication sign-in.
// Passwords are never stored in client code or Firestore.
export const STAFF_USERNAME_DIRECTORY: Record<string, StaffAccountDirectoryEntry> = {
  asbichi: {
    username: 'Asbichi',
    email: 'bichitech2@gmail.com',
    displayName: 'School Administrator',
    role: UserRole.ADMIN,
    section: 'all',
    label: 'Main Administrator (All Sections)',
  },
  markaz1: {
    username: 'markaz1',
    email: 'markaz1@markazuthman.edu.ng',
    displayName: 'Western Education Bursar',
    role: UserRole.BURSAR,
    section: SectionId.WESTERN,
    label: 'Bursar — Western Education',
  },
  markaz2: {
    username: 'markaz2',
    email: 'markaz2@markazuthman.edu.ng',
    displayName: 'Hadda (Fri–Sun) Bursar',
    role: UserRole.BURSAR,
    section: SectionId.HADDA_FRI_SUN,
    label: 'Bursar — Hadda (Fri–Sun)',
  },
  markaz3: {
    username: 'markaz3',
    email: 'markaz3@markazuthman.edu.ng',
    displayName: 'Hadda (Sat–Wed) Bursar',
    role: UserRole.BURSAR,
    section: SectionId.HADDA_SAT_WED,
    label: 'Bursar — Hadda (Sat–Wed)',
  },
  bash1: {
    username: 'Bash1',
    email: 'goggobashir75@gmail.com',
    displayName: 'School Secretary',
    role: UserRole.SECRETARY,
    section: 'all',
    label: 'Secretary (Read-Only All Records)',
  },
};

export const LEARNER_CREDENTIALS: Record<
  string,
  {
    username: string;
    password: string;
    email: string;
    role: UserRole;
    assignedSection: AssignedSection;
    displayName: string;
  }
> = {
  asbichi: {
    username: 'Asbichi',
    password: 'Mamawalid',
    email: 'bichitech2@gmail.com',
    role: UserRole.ADMIN,
    assignedSection: 'all',
    displayName: 'School Administrator',
  },
  bash1: {
    username: 'Bash1',
    password: 'Bash123',
    email: 'goggobashir75@gmail.com',
    role: UserRole.SECRETARY,
    assignedSection: 'all',
    displayName: 'School Secretary',
  },
  markaz1: {
    username: 'markaz1',
    password: 'Markaz123',
    email: 'markaz1@markazuthman.edu.ng',
    role: UserRole.BURSAR,
    assignedSection: SectionId.WESTERN,
    displayName: 'Western Education Bursar',
  },
  markaz2: {
    username: 'markaz2',
    password: 'Markaz234',
    email: 'markaz2@markazuthman.edu.ng',
    role: UserRole.BURSAR,
    assignedSection: SectionId.HADDA_FRI_SUN,
    displayName: 'Hadda (Fri–Sun) Bursar',
  },
  markaz3: {
    username: 'markaz3',
    password: 'Markaz345',
    email: 'markaz3@markazuthman.edu.ng',
    role: UserRole.BURSAR,
    assignedSection: SectionId.HADDA_SAT_WED,
    displayName: 'Hadda (Sat–Wed) Bursar',
  },
};

export function resolveStaffIdentifierToEmail(raw: string): string {
  const cleaned = raw.trim();
  const entry = STAFF_USERNAME_DIRECTORY[cleaned.toLowerCase()];
  return entry ? entry.email : cleaned;
}

export function lookupStaffEntryByEmail(email?: string | null): StaffAccountDirectoryEntry | undefined {
  const target = (email || '').trim().toLowerCase();
  if (!target) return undefined;
  return Object.values(STAFF_USERNAME_DIRECTORY).find((entry) => entry.email.toLowerCase() === target);
}

export interface SectionMeta {
  id: SectionId;
  label: string;
  shortLabel: string;
  schedule: string;
  prefix: string;
  defaultFee: number;
  classLevels: string[];
  accentHex: string;
  tintHex: string;
}

export const SECTIONS: Record<SectionId, SectionMeta> = {
  [SectionId.WESTERN]: {
    id: SectionId.WESTERN,
    label: 'Western Education Section',
    shortLabel: 'Western Education',
    schedule: 'Monday – Friday',
    prefix: 'MUA-W',
    defaultFee: 45000,
    classLevels: [
      'Nursery 1',
      'Nursery 2',
      'Primary 1',
      'Primary 2',
      'Primary 3',
      'Primary 4',
      'Primary 5',
      'Primary 6',
      'JSS 1',
      'JSS 2',
      'JSS 3',
    ],
    accentHex: '#0B2545',
    tintHex: '#DCEAF7',
  },
  [SectionId.HADDA_FRI_SUN]: {
    id: SectionId.HADDA_FRI_SUN,
    label: 'Hadda (Friday–Sunday) Section',
    shortLabel: 'Hadda (Fri–Sun)',
    schedule: 'Friday – Sunday',
    prefix: 'MUA-HFS',
    defaultFee: 15000,
    classLevels: [
      'Tamhidi (Foundation)',
      'Hadda Level 1',
      'Hadda Level 2',
      'Hadda Level 3',
      'Tahfiz Junior',
      'Tahfiz Senior',
    ],
    accentHex: '#1D4ED8',
    tintHex: '#EBF3FA',
  },
  [SectionId.HADDA_SAT_WED]: {
    id: SectionId.HADDA_SAT_WED,
    label: 'Hadda (Saturday–Wednesday) Section',
    shortLabel: 'Hadda (Sat–Wed)',
    schedule: 'Saturday – Wednesday',
    prefix: 'MUA-HSW',
    defaultFee: 20000,
    classLevels: [
      'Tamhidi (Foundation)',
      'Hadda Level 1',
      'Hadda Level 2',
      'Hadda Level 3',
      'Tahfiz Junior',
      'Tahfiz Senior',
      'Khatam Class',
    ],
    accentHex: '#3B82F6',
    tintHex: '#EEF6FF',
  },
};

export const SECTION_LIST: SectionMeta[] = [
  SECTIONS[SectionId.WESTERN],
  SECTIONS[SectionId.HADDA_FRI_SUN],
  SECTIONS[SectionId.HADDA_SAT_WED],
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.CASH]: 'Cash',
  [PaymentMethod.BANK_TRANSFER]: 'Bank Transfer',
  [PaymentMethod.POS]: 'POS Terminal',
  [PaymentMethod.CHEQUE]: 'Cheque',
};

export const TERMS: AcademicTerm[] = [
  AcademicTerm.FIRST,
  AcademicTerm.SECOND,
  AcademicTerm.THIRD,
];

export interface SchoolSettings {
  schoolNameAr: string;
  schoolNameEn: string;
  address: string;
  academicYear: string;
  currentTerm: AcademicTerm;
  westernFee: number;
  haddaFriSunFee: number;
  haddaSatWedFee: number;
  seeded: boolean;
  updatedAt?: unknown;
  updatedByUid: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  username: string;
  role: UserRole;
  assignedSection: AssignedSection;
  status: AccountStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BursarAccount {
  id: string;
  fullName: string;
  username: string;
  email: string;
  phone: string;
  section: SectionId;
  status: BursarStatus;
  linkedUid: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  regNumber: string;
  fullName: string;
  gender: Gender;
  section: SectionId;
  classLevel: string;
  guardianName: string;
  guardianPhone: string;
  termFee: number;
  totalPaid: number;
  balance: number;
  paymentStatus: PaymentStatus;
  academicYear: string;
  currentTerm: AcademicTerm;
  lastPaymentDate: string;
  createdByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Payment {
  id: string;
  receiptNumber: string;
  receiptKey: string;
  studentId: string;
  studentRegNumber: string;
  studentName: string;
  section: SectionId;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  term: AcademicTerm;
  academicYear: string;
  payerName: string;
  notes: string;
  recordedByUid: string;
  recordedByName: string;
  recordedByEmail: string;
  createdAt?: unknown;
}

export interface SectionMetrics {
  section: SectionId;
  totalStudents: number;
  paidStudents: number;
  partialStudents: number;
  unpaidStudents: number;
  totalRevenue: number;
  expectedRevenue: number;
  outstandingFees: number;
  collectionRate: number;
}

export function formatNaira(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₦${safe.toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;
}

export function formatNairaCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe >= 1_000_000) {
    return `₦${(safe / 1_000_000).toFixed(2).replace(/\.?0+$/, '')}M`;
  }
  if (safe >= 1_000) {
    return `₦${(safe / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `₦${safe.toLocaleString('en-NG')}`;
}

export function normalizeReceiptKey(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
}

export function normalizeRegNumber(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

export function computePaymentStatus(totalPaid: number, termFee: number): PaymentStatus {
  if (termFee <= 0 || totalPaid >= termFee) return PaymentStatus.PAID;
  if (totalPaid > 0) return PaymentStatus.PARTIAL;
  return PaymentStatus.UNPAID;
}

export function computeSectionMetrics(students: Student[], payments: Payment[], section: SectionId): SectionMetrics {
  const secStudents = students.filter((s) => s.section === section);
  const secPayments = payments.filter((p) => p.section === section);
  const paidStudents = secStudents.filter((s) => s.paymentStatus === PaymentStatus.PAID).length;
  const partialStudents = secStudents.filter((s) => s.paymentStatus === PaymentStatus.PARTIAL).length;
  const unpaidStudents = secStudents.filter((s) => s.paymentStatus === PaymentStatus.UNPAID).length;
  const totalRevenue = secPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const expectedRevenue = secStudents.reduce((sum, s) => sum + (Number(s.termFee) || 0), 0);
  const outstandingFees = secStudents.reduce((sum, s) => sum + Math.max(0, Number(s.balance) || 0), 0);
  const collectionRate = expectedRevenue > 0 ? Math.min(100, Math.round((totalRevenue / expectedRevenue) * 100)) : 0;

  return {
    section,
    totalStudents: secStudents.length,
    paidStudents,
    partialStudents,
    unpaidStudents,
    totalRevenue,
    expectedRevenue,
    outstandingFees,
    collectionRate,
  };
}

export function getDefaultFeeForSection(settings: SchoolSettings, section: SectionId): number {
  switch (section) {
    case SectionId.WESTERN:
      return settings.westernFee;
    case SectionId.HADDA_FRI_SUN:
      return settings.haddaFriSunFee;
    case SectionId.HADDA_SAT_WED:
      return settings.haddaSatWedFee;
  }
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const ts = Date.now().toString(36).toUpperCase();
  return `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}
