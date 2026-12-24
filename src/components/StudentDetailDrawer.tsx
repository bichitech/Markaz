import { Edit3, Plus, Printer, Trash2, X } from 'lucide-react';
import {
  formatNaira,
  type Payment,
  PAYMENT_METHOD_LABELS,
  PaymentStatus,
  SECTIONS,
  type Student,
} from '../types/school';

interface StudentDetailDrawerProps {
  student: Student;
  payments: Payment[];
  isAdmin: boolean;
  readOnly?: boolean;
  onClose: () => void;
  onRecordPayment: (student: Student) => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
  onViewReceipt: (payment: Payment) => void;
}

export function StudentDetailDrawer({
  student,
  payments,
  isAdmin,
  readOnly = false,
  onClose,
  onRecordPayment,
  onEdit,
  onDelete,
  onViewReceipt,
}: StudentDetailDrawerProps) {
  const studentPayments = payments
    .filter((p) => p.studentId === student.id)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));

  const statusLabel =
    student.paymentStatus === PaymentStatus.PAID
      ? 'Paid in Full'
      : student.paymentStatus === PaymentStatus.PARTIAL
      ? 'Partial Payment'
      : 'Unpaid';

  const statusColor =
    student.paymentStatus === PaymentStatus.PAID
      ? 'text-[#0B2545]'
      : student.paymentStatus === PaymentStatus.PARTIAL
      ? 'text-[#2563EB]'
      : 'text-[#B91C1C]';

  return (
    <div className="fixed inset-0 z-40 bg-[#071930]/50 flex justify-end">
      <div className="w-full max-w-lg bg-white h-full border-l border-[#DCE5F0] flex flex-col overflow-hidden">
        <div className="px-6 py-5 bg-[#EEF4FB] border-b border-[#DCE5F0] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-xs text-[#2563EB] font-medium tabular-nums">{student.regNumber}</p>
            <h2 className="text-xl font-bold text-[#0B2545] mt-0.5 truncate">{student.fullName}</h2>
            <p className="text-xs text-[#4C627C] mt-1">
              {SECTIONS[student.section].shortLabel} · {student.classLevel} · {student.gender === 'male' ? 'Male' : 'Female'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="p-1.5 text-[#4C627C] hover:text-[#0B2545] rounded-lg hover:bg-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Fee Summary Strip */}
          <div className="grid grid-cols-3 gap-4 pb-5 border-b border-[#DCE5F0]">
            <div>
              <p className="text-xs text-[#4C627C]">Term Fee</p>
              <p className="font-mono text-base font-semibold text-[#0B2545] mt-1 tabular-nums">
                {formatNaira(student.termFee)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#4C627C]">Total Paid</p>
              <p className="font-mono text-base font-semibold text-[#2563EB] mt-1 tabular-nums">
                {formatNaira(student.totalPaid)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#4C627C]">Balance</p>
              <p
                className={`font-mono text-base font-semibold mt-1 tabular-nums ${
                  student.balance > 0 ? 'text-[#B91C1C]' : 'text-[#0B2545]'
                }`}
              >
                {formatNaira(student.balance)}
              </p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm pb-5 border-b border-[#DCE5F0]">
            <div>
              <dt className="text-xs text-[#4C627C]">Payment Status</dt>
              <dd className={`font-semibold mt-0.5 ${statusColor}`}>{statusLabel}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#4C627C]">Session / Term</dt>
              <dd className="font-medium text-[#0B2545] mt-0.5">
                {student.currentTerm} · {student.academicYear}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4C627C]">Guardian Name</dt>
              <dd className="font-medium text-[#0B2545] mt-0.5">{student.guardianName || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#4C627C]">Guardian Phone</dt>
              <dd className="font-mono text-xs font-medium text-[#0B2545] mt-0.5 tabular-nums">
                {student.guardianPhone || '—'}
              </dd>
            </div>
          </dl>

          {/* Actions */}
          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onRecordPayment(student)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Record Payment
              </button>
              <button
                type="button"
                onClick={() => onEdit(student)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] bg-white border border-[#C3D2E3] rounded-lg hover:bg-[#EEF4FB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit Details
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onDelete(student)}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>
          )}

          {/* Individual Payment History */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#0B2545]">
                Payment History ({studentPayments.length})
              </h3>
            </div>

            {studentPayments.length === 0 ? (
              <div className="py-8 px-4 text-center bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg">
                <p className="text-sm font-medium text-[#0B2545]">No payments recorded yet</p>
                <p className="text-xs text-[#4C627C] mt-1">
                  Record this student&apos;s first official fee payment to issue a receipt.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#DCE5F0] border-t border-b border-[#DCE5F0]">
                {studentPayments.map((p) => (
                  <div key={p.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[#0B2545] tabular-nums">
                        {p.receiptNumber}
                      </p>
                      <p className="text-xs text-[#4C627C] mt-0.5">
                        {p.paymentDate} · {PAYMENT_METHOD_LABELS[p.paymentMethod]} · {p.recordedByName}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums">
                        {formatNaira(p.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onViewReceipt(p)}
                        className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] bg-[#EEF4FB] rounded-md hover:bg-[#DCEAF7] transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Receipt
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
