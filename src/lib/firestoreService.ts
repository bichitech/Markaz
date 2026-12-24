import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  AcademicTerm,
  type AccountStatus,
  type AssignedSection,
  type BursarAccount,
  type BursarStatus,
  computePaymentStatus,
  type Gender,
  generateSafeId,
  lookupStaffEntryByEmail,
  normalizeReceiptKey,
  normalizeRegNumber,
  type Payment,
  PaymentMethod,
  PaymentStatus,
  SCHOOL_IDENTITY,
  type SchoolSettings,
  SectionId,
  SECTIONS,
  type Student,
  UserRole,
  type UserProfile,
} from '../types/school';

export const DEFAULT_SCHOOL_SETTINGS: Omit<SchoolSettings, 'updatedAt' | 'updatedByUid'> = {
  schoolNameAr: SCHOOL_IDENTITY.arabicName,
  schoolNameEn: SCHOOL_IDENTITY.englishName,
  address: SCHOOL_IDENTITY.address,
  academicYear: '2026/2027',
  currentTerm: AcademicTerm.FIRST,
  westernFee: SECTIONS[SectionId.WESTERN].defaultFee,
  haddaFriSunFee: SECTIONS[SectionId.HADDA_FRI_SUN].defaultFee,
  haddaSatWedFee: SECTIONS[SectionId.HADDA_SAT_WED].defaultFee,
  seeded: false,
};

export function isBootstrappedAdminEmail(email?: string | null): boolean {
  return (email || '').toLowerCase() === SCHOOL_IDENTITY.bootstrappedAdminEmail.toLowerCase();
}

export function isBootstrappedSecretaryEmail(email?: string | null): boolean {
  return (email || '').toLowerCase() === SCHOOL_IDENTITY.bootstrappedSecretaryEmail.toLowerCase();
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const userRef = doc(db, 'users', user.uid);
  const isDefaultAdmin = Boolean(user.emailVerified && isBootstrappedAdminEmail(user.email));
  const isDefaultSecretary = Boolean(user.emailVerified && isBootstrappedSecretaryEmail(user.email));
  const staffEntry = lookupStaffEntryByEmail(user.email);
  const defaultUsername = (staffEntry?.username || (user.email || 'staff').split('@')[0]).slice(0, 60);
  const displayName = (user.displayName || staffEntry?.displayName || defaultUsername || 'School Staff').slice(0, 120);
  const email = (user.email || '').slice(0, 180);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      // Ensure bootstrapped admin profile always reflects admin access if needed
      if (isDefaultAdmin && (existing.role !== UserRole.ADMIN || existing.status !== 'active')) {
        await updateDoc(userRef, {
          role: UserRole.ADMIN,
          assignedSection: 'all',
          status: 'active',
          updatedAt: serverTimestamp(),
        });
        return {
          ...existing,
          role: UserRole.ADMIN,
          assignedSection: 'all',
          status: 'active',
        };
      }
      if (isDefaultSecretary && existing.role === UserRole.PENDING && existing.status === 'pending') {
        await updateDoc(userRef, {
          role: UserRole.SECRETARY,
          assignedSection: 'all',
          status: 'active',
          updatedAt: serverTimestamp(),
        });
        return {
          ...existing,
          role: UserRole.SECRETARY,
          assignedSection: 'all',
          status: 'active',
        };
      }
      return existing;
    }

    const resolvedRole = isDefaultAdmin
      ? UserRole.ADMIN
      : isDefaultSecretary
      ? UserRole.SECRETARY
      : UserRole.PENDING;
    const resolvedSection: AssignedSection = isDefaultAdmin || isDefaultSecretary ? 'all' : 'none';
    const resolvedStatus: AccountStatus = isDefaultAdmin || isDefaultSecretary ? 'active' : 'pending';

    const newProfile: Record<string, unknown> = {
      uid: user.uid,
      email,
      displayName,
      username: defaultUsername,
      role: resolvedRole,
      assignedSection: resolvedSection,
      status: resolvedStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(userRef, newProfile);

    // If bootstrapped admin signs in and settings/school doesn't exist yet, initialize it cleanly.
    if (isDefaultAdmin) {
      const settingsRef = doc(db, 'settings', 'school');
      const settingsSnap = await getDoc(settingsRef);
      if (!settingsSnap.exists()) {
        await setDoc(settingsRef, {
          ...DEFAULT_SCHOOL_SETTINGS,
          updatedByUid: user.uid,
          updatedAt: serverTimestamp(),
        });
      }
    }

    return {
      uid: user.uid,
      email,
      displayName,
      username: defaultUsername,
      role: resolvedRole,
      assignedSection: resolvedSection,
      status: resolvedStatus,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function ensureSchoolSettings(adminUid: string): Promise<void> {
  const settingsRef = doc(db, 'settings', 'school');
  try {
    const snap = await getDoc(settingsRef);
    if (!snap.exists()) {
      await setDoc(settingsRef, {
        ...DEFAULT_SCHOOL_SETTINGS,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/school');
  }
}

export function subscribeSchoolSettings(
  onData: (settings: SchoolSettings) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, 'settings', 'school');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as SchoolSettings);
      } else {
        onData({
          ...DEFAULT_SCHOOL_SETTINGS,
          updatedByUid: '',
        });
      }
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.GET, 'settings/school');
    }
  );
}

export async function updateSchoolSettings(
  adminUid: string,
  settings: Omit<SchoolSettings, 'updatedAt' | 'updatedByUid'>
): Promise<void> {
  const ref = doc(db, 'settings', 'school');
  try {
    await setDoc(ref, {
      schoolNameAr: settings.schoolNameAr.trim().slice(0, 120),
      schoolNameEn: settings.schoolNameEn.trim().slice(0, 120),
      address: settings.address.trim().slice(0, 200),
      academicYear: settings.academicYear.trim().slice(0, 20),
      currentTerm: settings.currentTerm,
      westernFee: Math.max(0, Number(settings.westernFee) || 0),
      haddaFriSunFee: Math.max(0, Number(settings.haddaFriSunFee) || 0),
      haddaSatWedFee: Math.max(0, Number(settings.haddaSatWedFee) || 0),
      seeded: Boolean(settings.seeded),
      updatedByUid: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'settings/school');
  }
}

export function subscribeStudents(
  role: UserRole,
  assignedSection: AssignedSection,
  onData: (students: Student[]) => void
): Unsubscribe {
  const colRef = collection(db, 'students');
  const q =
    role === UserRole.ADMIN || role === UserRole.SECRETARY
      ? query(colRef, limit(500))
      : query(colRef, where('section', '==', assignedSection), limit(500));

  return onSnapshot(
    q,
    (snap) => {
      const items: Student[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Student, 'id'>) }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'students');
    }
  );
}

export function subscribePayments(
  role: UserRole,
  assignedSection: AssignedSection,
  onData: (payments: Payment[]) => void
): Unsubscribe {
  const colRef = collection(db, 'payments');
  const q =
    role === UserRole.ADMIN || role === UserRole.SECRETARY
      ? query(colRef, limit(500))
      : query(colRef, where('section', '==', assignedSection), limit(500));

  return onSnapshot(
    q,
    (snap) => {
      const items: Payment[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Payment, 'id'>) }))
        .sort((a, b) => {
          const cmp = b.paymentDate.localeCompare(a.paymentDate);
          if (cmp !== 0) return cmp;
          return b.receiptNumber.localeCompare(a.receiptNumber);
        });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'payments');
    }
  );
}

export function subscribeUsers(onData: (users: UserProfile[]) => void): Unsubscribe {
  const q = query(collection(db, 'users'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as UserProfile);
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  );
}

export function subscribeBursars(onData: (bursars: BursarAccount[]) => void): Unsubscribe {
  const q = query(collection(db, 'bursars'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: BursarAccount[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<BursarAccount, 'id'>) }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'bursars');
    }
  );
}

export async function updateUserRoleAccess(
  uid: string,
  payload: {
    displayName: string;
    username: string;
    role: UserRole;
    assignedSection: AssignedSection;
    status: AccountStatus;
  }
): Promise<void> {
  const ref = doc(db, 'users', uid);
  try {
    await updateDoc(ref, {
      displayName: payload.displayName.trim().slice(0, 120),
      username: payload.username.trim().slice(0, 60),
      role: payload.role,
      assignedSection: payload.assignedSection,
      status: payload.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function saveBursarAccount(
  adminUid: string,
  input: {
    id?: string;
    fullName: string;
    username: string;
    email: string;
    phone: string;
    section: SectionId;
    status: BursarStatus;
    linkedUid?: string;
  }
): Promise<string> {
  const id = input.id || generateSafeId('BUR');
  const ref = doc(db, 'bursars', id);
  try {
    if (input.id) {
      await updateDoc(ref, {
        fullName: input.fullName.trim().slice(0, 120),
        username: input.username.trim().slice(0, 60),
        email: input.email.trim().toLowerCase().slice(0, 180),
        phone: input.phone.trim().slice(0, 30),
        section: input.section,
        status: input.status,
        linkedUid: (input.linkedUid || '').trim().slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        fullName: input.fullName.trim().slice(0, 120),
        username: input.username.trim().slice(0, 60),
        email: input.email.trim().toLowerCase().slice(0, 180),
        phone: input.phone.trim().slice(0, 30),
        section: input.section,
        status: input.status,
        linkedUid: (input.linkedUid || '').trim().slice(0, 128),
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `bursars/${id}`);
  }
}

export async function deleteBursarAccount(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'bursars', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `bursars/${id}`);
  }
}

export async function registerStudent(
  actorUid: string,
  input: {
    regNumber: string;
    fullName: string;
    gender: Gender;
    section: SectionId;
    classLevel: string;
    guardianName: string;
    guardianPhone: string;
    termFee: number;
    academicYear: string;
    currentTerm: AcademicTerm;
  }
): Promise<string> {
  const id = generateSafeId('STU');
  const regNumber = normalizeRegNumber(input.regNumber);
  const termFee = Math.max(0, Number(input.termFee) || 0);
  const ref = doc(db, 'students', id);

  try {
    await setDoc(ref, {
      regNumber,
      fullName: input.fullName.trim().slice(0, 120),
      gender: input.gender,
      section: input.section,
      classLevel: input.classLevel.trim().slice(0, 60),
      guardianName: input.guardianName.trim().slice(0, 120),
      guardianPhone: input.guardianPhone.trim().slice(0, 30),
      termFee,
      totalPaid: 0,
      balance: termFee,
      paymentStatus: termFee === 0 ? PaymentStatus.PAID : PaymentStatus.UNPAID,
      academicYear: input.academicYear.trim().slice(0, 20),
      currentTerm: input.currentTerm,
      lastPaymentDate: '',
      createdByUid: actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `students/${id}`);
  }
}

export async function updateStudentDetails(
  studentId: string,
  isAdmin: boolean,
  currentStudent: Student,
  updates: {
    fullName: string;
    gender: Gender;
    classLevel: string;
    guardianName: string;
    guardianPhone: string;
    termFee?: number;
  }
): Promise<void> {
  const ref = doc(db, 'students', studentId);
  try {
    if (isAdmin && typeof updates.termFee === 'number') {
      const termFee = Math.max(0, updates.termFee);
      const balance = Math.max(0, termFee - currentStudent.totalPaid);
      const paymentStatus = computePaymentStatus(currentStudent.totalPaid, termFee);
      await updateDoc(ref, {
        fullName: updates.fullName.trim().slice(0, 120),
        gender: updates.gender,
        classLevel: updates.classLevel.trim().slice(0, 60),
        guardianName: updates.guardianName.trim().slice(0, 120),
        guardianPhone: updates.guardianPhone.trim().slice(0, 30),
        termFee,
        balance,
        paymentStatus,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        fullName: updates.fullName.trim().slice(0, 120),
        gender: updates.gender,
        classLevel: updates.classLevel.trim().slice(0, 60),
        guardianName: updates.guardianName.trim().slice(0, 120),
        guardianPhone: updates.guardianPhone.trim().slice(0, 30),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `students/${studentId}`);
  }
}

export async function deleteStudentRecord(studentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `students/${studentId}`);
  }
}

export async function checkReceiptExists(rawReceiptNumber: string): Promise<boolean> {
  const key = normalizeReceiptKey(rawReceiptNumber);
  if (!key || key.length < 2) return false;
  try {
    const snap = await getDoc(doc(db, 'receipts', key));
    return snap.exists();
  } catch {
    return false;
  }
}

export class DuplicateReceiptError extends Error {
  constructor(receiptNumber: string) {
    super(`Receipt number "${receiptNumber}" has already been used. Please enter a unique official receipt number.`);
    this.name = 'DuplicateReceiptError';
  }
}

export async function recordFeePayment(
  actor: { uid: string; displayName: string; email: string },
  input: {
    studentId: string;
    receiptNumber: string;
    amount: number;
    paymentDate: string;
    paymentMethod: PaymentMethod;
    term: AcademicTerm;
    academicYear: string;
    payerName: string;
    notes: string;
  }
): Promise<Payment> {
  const receiptNumber = input.receiptNumber.trim().slice(0, 50);
  const receiptKey = normalizeReceiptKey(receiptNumber);
  if (receiptKey.length < 2) {
    throw new Error('Please enter a valid official receipt number.');
  }
  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  const paymentId = generateSafeId('PAY');
  const receiptRef = doc(db, 'receipts', receiptKey);
  const studentRef = doc(db, 'students', input.studentId);
  const paymentRef = doc(db, 'payments', paymentId);

  try {
    const createdPayment = await runTransaction(db, async (tx) => {
      const receiptSnap = await tx.get(receiptRef);
      if (receiptSnap.exists()) {
        throw new DuplicateReceiptError(receiptNumber);
      }

      const studentSnap = await tx.get(studentRef);
      if (!studentSnap.exists()) {
        throw new Error('Student record not found.');
      }

      const student = studentSnap.data() as Omit<Student, 'id'>;
      const newTotalPaid = Number(student.totalPaid || 0) + amount;
      const newBalance = Math.max(0, Number(student.termFee || 0) - newTotalPaid);
      const newStatus = computePaymentStatus(newTotalPaid, Number(student.termFee || 0));
      const newLastPaymentDate =
        !student.lastPaymentDate || input.paymentDate >= student.lastPaymentDate
          ? input.paymentDate
          : student.lastPaymentDate;

      const paymentData: Omit<Payment, 'id'> = {
        receiptNumber,
        receiptKey,
        studentId: input.studentId,
        studentRegNumber: student.regNumber,
        studentName: student.fullName,
        section: student.section,
        amount,
        paymentDate: input.paymentDate,
        paymentMethod: input.paymentMethod,
        term: input.term,
        academicYear: input.academicYear,
        payerName: (input.payerName || student.guardianName || student.fullName).trim().slice(0, 120),
        notes: (input.notes || '').trim().slice(0, 300),
        recordedByUid: actor.uid,
        recordedByName: (actor.displayName || 'Bursar').trim().slice(0, 120),
        recordedByEmail: (actor.email || '').trim().slice(0, 180),
        createdAt: serverTimestamp(),
      };

      tx.set(receiptRef, {
        receiptNumber,
        paymentId,
        studentId: input.studentId,
        section: student.section,
        amount,
        recordedByUid: actor.uid,
        createdAt: serverTimestamp(),
      });

      tx.set(paymentRef, paymentData);

      tx.update(studentRef, {
        totalPaid: newTotalPaid,
        balance: newBalance,
        paymentStatus: newStatus,
        lastPaymentDate: newLastPaymentDate,
        updatedAt: serverTimestamp(),
      });

      return { id: paymentId, ...paymentData } as Payment;
    });

    return createdPayment;
  } catch (error) {
    if (error instanceof DuplicateReceiptError) {
      throw error;
    }
    if (error instanceof Error && (error.message.includes('Student record') || error.message.includes('receipt number'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `payments/${paymentId}`);
  }
}

export async function voidPaymentAdmin(payment: Payment): Promise<void> {
  const paymentRef = doc(db, 'payments', payment.id);
  const receiptRef = doc(db, 'receipts', payment.receiptKey);
  const studentRef = doc(db, 'students', payment.studentId);

  try {
    await runTransaction(db, async (tx) => {
      const studentSnap = await tx.get(studentRef);
      if (studentSnap.exists()) {
        const student = studentSnap.data() as Omit<Student, 'id'>;
        const newTotalPaid = Math.max(0, Number(student.totalPaid || 0) - Number(payment.amount || 0));
        const newBalance = Math.max(0, Number(student.termFee || 0) - newTotalPaid);
        const newStatus = computePaymentStatus(newTotalPaid, Number(student.termFee || 0));
        tx.update(studentRef, {
          totalPaid: newTotalPaid,
          balance: newBalance,
          paymentStatus: newStatus,
          updatedAt: serverTimestamp(),
        });
      }
      tx.delete(paymentRef);
      tx.delete(receiptRef);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `payments/${payment.id}`);
  }
}

export function generateNextRegNumber(students: Student[], section: SectionId, year = '2026'): string {
  const prefix = `${SECTIONS[section].prefix}-${year}-`;
  let maxSeq = 0;
  for (const s of students) {
    if (s.regNumber.startsWith(prefix)) {
      const tail = Number(s.regNumber.slice(prefix.length));
      if (Number.isFinite(tail) && tail > maxSeq) {
        maxSeq = tail;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export async function loadIllustrativeSampleData(
  admin: { uid: string; displayName: string; email: string },
  settings: SchoolSettings
): Promise<void> {
  const settingsRef = doc(db, 'settings', 'school');
  const existing = await getDoc(settingsRef);
  if (existing.exists() && (existing.data() as SchoolSettings).seeded) {
    return;
  }

  const sampleStudents: Array<{
    id: string;
    regNumber: string;
    fullName: string;
    gender: Gender;
    section: SectionId;
    classLevel: string;
    guardianName: string;
    guardianPhone: string;
    termFee: number;
    paidAmount: number;
    receiptNumber?: string;
    paymentDate?: string;
    paymentMethod?: PaymentMethod;
  }> = [
    {
      id: 'SAMPLE-W-001',
      regNumber: 'MUA-W-2026-0001',
      fullName: 'Abubakar Sadiq Bello',
      gender: 'male',
      section: SectionId.WESTERN,
      classLevel: 'Primary 5',
      guardianName: 'Alhaji Bello Usman',
      guardianPhone: '0803 412 8810',
      termFee: settings.westernFee,
      paidAmount: settings.westernFee,
      receiptNumber: 'REC-2026-1001',
      paymentDate: '2026-09-18',
      paymentMethod: PaymentMethod.BANK_TRANSFER,
    },
    {
      id: 'SAMPLE-W-002',
      regNumber: 'MUA-W-2026-0002',
      fullName: 'Amina Yusuf Danjuma',
      gender: 'female',
      section: SectionId.WESTERN,
      classLevel: 'JSS 2',
      guardianName: 'Mal. Yusuf Danjuma',
      guardianPhone: '0802 778 3104',
      termFee: settings.westernFee,
      paidAmount: Math.round(settings.westernFee * 0.5),
      receiptNumber: 'REC-2026-1002',
      paymentDate: '2026-10-04',
      paymentMethod: PaymentMethod.CASH,
    },
    {
      id: 'SAMPLE-W-003',
      regNumber: 'MUA-W-2026-0003',
      fullName: 'Ibrahim Musa Garba',
      gender: 'male',
      section: SectionId.WESTERN,
      classLevel: 'Primary 3',
      guardianName: 'Hajiya Maryam Garba',
      guardianPhone: '0814 550 2291',
      termFee: settings.westernFee,
      paidAmount: 0,
    },
    {
      id: 'SAMPLE-HFS-001',
      regNumber: 'MUA-HFS-2026-0001',
      fullName: 'Fatima Zahra Sani',
      gender: 'female',
      section: SectionId.HADDA_FRI_SUN,
      classLevel: 'Hadda Level 2',
      guardianName: 'Dr. Sani Lawal',
      guardianPhone: '0806 901 4432',
      termFee: settings.haddaFriSunFee,
      paidAmount: settings.haddaFriSunFee,
      receiptNumber: 'REC-2026-2001',
      paymentDate: '2026-09-25',
      paymentMethod: PaymentMethod.POS,
    },
    {
      id: 'SAMPLE-HFS-002',
      regNumber: 'MUA-HFS-2026-0002',
      fullName: 'Umar Farouk Abdullahi',
      gender: 'male',
      section: SectionId.HADDA_FRI_SUN,
      classLevel: 'Tahfiz Junior',
      guardianName: 'Mal. Abdullahi Kano',
      guardianPhone: '0805 612 7809',
      termFee: settings.haddaFriSunFee,
      paidAmount: settings.haddaFriSunFee,
      receiptNumber: 'REC-2026-2002',
      paymentDate: '2026-10-12',
      paymentMethod: PaymentMethod.BANK_TRANSFER,
    },
    {
      id: 'SAMPLE-HFS-003',
      regNumber: 'MUA-HFS-2026-0003',
      fullName: 'Zainab Haruna Sule',
      gender: 'female',
      section: SectionId.HADDA_FRI_SUN,
      classLevel: 'Tamhidi (Foundation)',
      guardianName: 'Engr. Haruna Sule',
      guardianPhone: '0809 334 1185',
      termFee: settings.haddaFriSunFee,
      paidAmount: 0,
    },
    {
      id: 'SAMPLE-HSW-001',
      regNumber: 'MUA-HSW-2026-0001',
      fullName: 'Ahmad Tijjani Mohammed',
      gender: 'male',
      section: SectionId.HADDA_SAT_WED,
      classLevel: 'Tahfiz Senior',
      guardianName: 'Alhaji Mohammed Rabiu',
      guardianPhone: '0803 880 5512',
      termFee: settings.haddaSatWedFee,
      paidAmount: settings.haddaSatWedFee,
      receiptNumber: 'REC-2026-3001',
      paymentDate: '2026-11-03',
      paymentMethod: PaymentMethod.CASH,
    },
    {
      id: 'SAMPLE-HSW-002',
      regNumber: 'MUA-HSW-2026-0002',
      fullName: 'Hafsat Kabir Shehu',
      gender: 'female',
      section: SectionId.HADDA_SAT_WED,
      classLevel: 'Hadda Level 3',
      guardianName: 'Mal. Kabir Shehu',
      guardianPhone: '0813 220 9941',
      termFee: settings.haddaSatWedFee,
      paidAmount: settings.haddaSatWedFee,
      receiptNumber: 'REC-2026-3002',
      paymentDate: '2026-11-14',
      paymentMethod: PaymentMethod.BANK_TRANSFER,
    },
    {
      id: 'SAMPLE-HSW-003',
      regNumber: 'MUA-HSW-2026-0003',
      fullName: 'Salman Idris Adamu',
      gender: 'male',
      section: SectionId.HADDA_SAT_WED,
      classLevel: 'Hadda Level 1',
      guardianName: 'Mal. Idris Adamu',
      guardianPhone: '0807 441 6670',
      termFee: settings.haddaSatWedFee,
      paidAmount: Math.round(settings.haddaSatWedFee * 0.4),
      receiptNumber: 'REC-2026-3003',
      paymentDate: '2026-12-02',
      paymentMethod: PaymentMethod.CASH,
    },
  ];

  // Batch 1: Students + Settings seeded sentinel
  const batch1 = writeBatch(db);
  for (const s of sampleStudents) {
    batch1.set(doc(db, 'students', s.id), {
      regNumber: s.regNumber,
      fullName: s.fullName,
      gender: s.gender,
      section: s.section,
      classLevel: s.classLevel,
      guardianName: s.guardianName,
      guardianPhone: s.guardianPhone,
      termFee: s.termFee,
      totalPaid: 0,
      balance: s.termFee,
      paymentStatus: PaymentStatus.UNPAID,
      academicYear: settings.academicYear,
      currentTerm: settings.currentTerm,
      lastPaymentDate: '',
      createdByUid: admin.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  batch1.set(settingsRef, {
    schoolNameAr: settings.schoolNameAr,
    schoolNameEn: settings.schoolNameEn,
    address: settings.address,
    academicYear: settings.academicYear,
    currentTerm: settings.currentTerm,
    westernFee: settings.westernFee,
    haddaFriSunFee: settings.haddaFriSunFee,
    haddaSatWedFee: settings.haddaSatWedFee,
    seeded: true,
    updatedByUid: admin.uid,
    updatedAt: serverTimestamp(),
  });
  await batch1.commit();

  // Batch 2: Sample payments + receipt locks + student balance updates (students now exist for security rule exists() check)
  const batch2 = writeBatch(db);
  for (const s of sampleStudents) {
    if (s.paidAmount > 0 && s.receiptNumber && s.paymentDate && s.paymentMethod) {
      const paymentId = `SAMPLE-PAY-${s.id}`;
      const receiptKey = normalizeReceiptKey(s.receiptNumber);
      const balance = Math.max(0, s.termFee - s.paidAmount);
      const status = computePaymentStatus(s.paidAmount, s.termFee);

      batch2.set(doc(db, 'receipts', receiptKey), {
        receiptNumber: s.receiptNumber,
        paymentId,
        studentId: s.id,
        section: s.section,
        amount: s.paidAmount,
        recordedByUid: admin.uid,
        createdAt: serverTimestamp(),
      });

      batch2.set(doc(db, 'payments', paymentId), {
        receiptNumber: s.receiptNumber,
        receiptKey,
        studentId: s.id,
        studentRegNumber: s.regNumber,
        studentName: s.fullName,
        section: s.section,
        amount: s.paidAmount,
        paymentDate: s.paymentDate,
        paymentMethod: s.paymentMethod,
        term: settings.currentTerm,
        academicYear: settings.academicYear,
        payerName: s.guardianName,
        notes: 'Illustrative sample fee payment',
        recordedByUid: admin.uid,
        recordedByName: admin.displayName || 'School Administrator',
        recordedByEmail: admin.email || SCHOOL_IDENTITY.bootstrappedAdminEmail,
        createdAt: serverTimestamp(),
      });

      batch2.update(doc(db, 'students', s.id), {
        totalPaid: s.paidAmount,
        balance,
        paymentStatus: status,
        lastPaymentDate: s.paymentDate,
        updatedAt: serverTimestamp(),
      });
    }
  }
  await batch2.commit();
}
