import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { checkReceiptExists, DuplicateReceiptError, recordFeePayment } from '../lib/firestoreService';
import {
  formatNaira,
  normalizeReceiptKey,
  type Payment,
  PaymentMethod,
  PAYMENT_METHOD_LABELS,
  type SchoolSettings,
  type SectionId,
  SECTIONS,
  type Student,
  todayIsoDate,
} from '../types/school';

interface PaymentModalProps {
  students: Student[];
  settings: SchoolSettings;
  actor: { uid: string; displayName: string; email: string };
  preselectedStudentId?: string;
  sectionScope?: SectionId;
  onClose: () => void;
  onRecorded: (payment: Payment) => void;
}

export function PaymentModal({
  students,
  settings,
  actor,
  preselectedStudentId,
  sectionScope,
  onClose,
  onRecorded,
}: PaymentModalProps) {
  const scopedStudents = useMemo(() => {
    return sectionScope ? students.filter((s) => s.section === sectionScope) : students;
  }, [students, sectionScope]);

  const preselectedStudent = useMemo(
    () => scopedStudents.find((s) => s.id === preselectedStudentId),
    [scopedStudents, preselectedStudentId]
  );

  const [studentId, setStudentId] = useState(preselectedStudentId || '');
  const [nameQuery, setNameQuery] = useState(preselectedStudent?.fullName || '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [paymentDate, setPaymentDate] = useState(todayIsoDate());
  const [amount, setAmount] = useState(
    preselectedStudent && preselectedStudent.balance > 0 ? String(preselectedStudent.balance) : ''
  );
  const [receiptNumber, setReceiptNumber] = useState('');
  const [receiptCheck, setReceiptCheck] = useState<'idle' | 'checking' | 'available' | 'duplicate'>('idle');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedStudent = useMemo(
    () => scopedStudents.find((s) => s.id === studentId),
    [scopedStudents, studentId]
  );

  const matchingStudents = useMemo(() => {
    const q = nameQuery.trim().toLowerCase();
    if (!q) return scopedStudents.slice(0, 8);
    return scopedStudents
      .filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.regNumber.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [scopedStudents, nameQuery]);

  useEffect(() => {
    const normalized = normalizeReceiptKey(receiptNumber);
    if (normalized.length < 3) {
      setReceiptCheck('idle');
      return;
    }
    let cancelled = false;
    setReceiptCheck('checking');
    const timer = window.setTimeout(async () => {
      const exists = await checkReceiptExists(normalized);
      if (!cancelled) {
        setReceiptCheck(exists ? 'duplicate' : 'available');
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [receiptNumber]);

  const numericAmount = Number(amount) || 0;

  function handleSelectStudent(s: Student) {
    setStudentId(s.id);
    setNameQuery(s.fullName);
    setShowSuggestions(false);
    if (!amount && s.balance > 0) {
      setAmount(String(s.balance));
    }
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    let resolvedId = studentId;
    if (!resolvedId && nameQuery.trim()) {
      const exact = scopedStudents.find(
        (s) =>
          s.fullName.toLowerCase() === nameQuery.trim().toLowerCase() ||
          s.regNumber.toLowerCase() === nameQuery.trim().toLowerCase()
      );
      if (exact) resolvedId = exact.id;
    }

    if (!resolvedId) {
      setError('Select a student name from the list.');
      return;
    }
    if (!paymentDate) {
      setError('Choose a payment date.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    if (normalizeReceiptKey(receiptNumber).length < 3) {
      setError('Enter a valid receipt number (at least 3 characters).');
      return;
    }
    if (receiptCheck === 'duplicate') {
      setError(`Receipt number "${receiptNumber}" is already used. Enter a different receipt number.`);
      return;
    }

    const chosenStudent = scopedStudents.find((s) => s.id === resolvedId);

    setSubmitting(true);
    try {
      const payment = await recordFeePayment(actor, {
        studentId: resolvedId,
        receiptNumber,
        amount: numericAmount,
        paymentDate,
        paymentMethod,
        term: settings.currentTerm,
        academicYear: settings.academicYear,
        payerName: chosenStudent?.guardianName || chosenStudent?.fullName || nameQuery.trim(),
        notes: '',
      });
      onRecorded(payment);
    } catch (err) {
      if (err instanceof DuplicateReceiptError) {
        setReceiptCheck('duplicate');
      }
      setError(err instanceof Error ? err.message : 'Unable to record fee payment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#071930]/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-md bg-white border border-[#DCE5F0] rounded-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-[#EEF4FB] border-b border-[#DCE5F0]">
          <h2 className="text-lg font-bold text-[#0B2545]">Record Payment</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-[#4C627C] hover:text-[#0B2545] rounded-lg hover:bg-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C] flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* 1. Student Name */}
          <div className="relative">
            <label htmlFor="pay-name" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
              Name
            </label>
            <input
              id="pay-name"
              type="text"
              value={nameQuery}
              disabled={Boolean(preselectedStudentId)}
              autoComplete="off"
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => window.setTimeout(() => setShowSuggestions(false), 150)}
              onChange={(e) => {
                setNameQuery(e.target.value);
                setStudentId('');
                setShowSuggestions(true);
              }}
              placeholder="Type or select student name"
              required
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB] disabled:bg-[#EEF4FB]"
            />
            {showSuggestions && !preselectedStudentId && matchingStudents.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 max-h-52 overflow-y-auto bg-white border border-[#C3D2E3] rounded-lg z-20 divide-y divide-[#EEF4FB]">
                {matchingStudents.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={() => handleSelectStudent(s)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#EEF4FB] flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0B2545] truncate">{s.fullName}</p>
                      <p className="text-[11px] text-[#4C627C] font-mono truncate">
                        {s.regNumber} · {SECTIONS[s.section].shortLabel}
                      </p>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[#B91C1C] tabular-nums shrink-0">
                      {formatNaira(s.balance)}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {selectedStudent && (
              <p className="mt-1 text-[11px] text-[#4C627C] font-mono tabular-nums">
                {SECTIONS[selectedStudent.section].shortLabel} · Balance {formatNaira(selectedStudent.balance)}
              </p>
            )}
          </div>

          {/* 2. Date */}
          <div>
            <label htmlFor="pay-date" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
              Date
            </label>
            <input
              id="pay-date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
              className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
            />
          </div>

          {/* 3. Amount */}
          <div>
            <label htmlFor="pay-amount" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
              Amount (₦)
            </label>
            <input
              id="pay-amount"
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 45000"
              required
              className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
            />
          </div>

          {/* 4. Receipt Number */}
          <div>
            <label htmlFor="pay-receipt" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
              Receipt Number
            </label>
            <input
              id="pay-receipt"
              type="text"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              placeholder="e.g. REC-2026-4012"
              required
              className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white border rounded-lg focus:outline-none focus:ring-2 ${
                receiptCheck === 'duplicate'
                  ? 'border-[#B91C1C] focus:ring-[#B91C1C]/30'
                  : receiptCheck === 'available'
                  ? 'border-[#2563EB] focus:ring-[#2563EB]/30'
                  : 'border-[#C3D2E3] focus:ring-[#2563EB]/30 focus:border-[#2563EB]'
              }`}
            />
            {receiptCheck === 'checking' && (
              <p className="mt-1 text-xs text-[#4C627C]">Checking receipt number...</p>
            )}
            {receiptCheck === 'available' && (
              <p className="mt-1 text-xs text-[#2563EB] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Receipt number is available.
              </p>
            )}
            {receiptCheck === 'duplicate' && (
              <p className="mt-1 text-xs text-[#B91C1C] flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5" />
                Duplicate receipt number. Enter another one.
              </p>
            )}
          </div>

          {/* 5. Payment Method */}
          <div>
            <label htmlFor="pay-method" className="block text-xs font-semibold text-[#0B2545] mb-1.5">
              Payment Method
            </label>
            <select
              id="pay-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#C3D2E3] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
            >
              {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#DCE5F0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-semibold text-[#4C627C] bg-white border border-[#C3D2E3] rounded-lg hover:bg-[#EEF4FB] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || receiptCheck === 'duplicate'}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] disabled:opacity-50 transition-colors cursor-pointer"
            >
              {submitting ? 'Saving...' : 'Save Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
