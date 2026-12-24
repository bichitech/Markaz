import { useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import { downloadReceiptPDF } from '../lib/exportService';
import {
  formatNaira,
  type Payment,
  PAYMENT_METHOD_LABELS,
  SCHOOL_IDENTITY,
  SECTIONS,
  type Student,
} from '../types/school';

interface ReceiptModalProps {
  payment: Payment;
  student?: Student;
  onClose: () => void;
}

export function ReceiptModal({ payment, student, onClose }: ReceiptModalProps) {
  const [emblemErr, setEmblemErr] = useState(false);
  const [sealErr, setSealErr] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-[#071930]/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-white border border-[#DCE5F0] rounded-xl overflow-hidden my-auto print-receipt">
        {/* Modal Action Header (hidden when printing) */}
        <div className="no-print flex items-center justify-between gap-4 px-5 py-3.5 bg-[#EEF4FB] border-b border-[#DCE5F0]">
          <span className="text-sm font-semibold text-[#0B2545]">Official Payment Receipt</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-white border border-[#C3D2E3] rounded-lg hover:bg-[#DCEAF7]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={() => downloadReceiptPDF(payment, student)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-1.5 text-[#4C627C] hover:text-[#0B2545] rounded-lg hover:bg-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-6 sm:p-8 bg-white">
          <div className="bg-[#0B2545] text-white rounded-lg p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {!emblemErr ? (
                <img
                  src={SCHOOL_IDENTITY.emblemPath}
                  alt="School Emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemErr(true)}
                  className="w-12 h-12 rounded-full object-cover bg-white shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-white text-[#0B2545] flex items-center justify-center font-bold text-xs shrink-0">
                  MUA
                </div>
              )}
              <div>
                <p className="font-arabic text-xl font-bold leading-tight">{SCHOOL_IDENTITY.arabicName}</p>
                <p className="text-xs text-[#DCEAF7]">{SCHOOL_IDENTITY.englishName}</p>
                <p className="text-[11px] text-[#BFD7F0] mt-0.5">{SCHOOL_IDENTITY.address}</p>
              </div>
            </div>
          </div>

          <div className="mt-4 px-4 py-2.5 bg-[#EEF4FB] border border-[#DCEAF7] rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-[#4C627C]">Receipt No: </span>
              <span className="font-mono font-semibold text-[#0B2545] tabular-nums">
                {payment.receiptNumber}
              </span>
            </div>
            <div>
              <span className="text-[#4C627C]">Payment Date: </span>
              <span className="font-mono font-semibold text-[#0B2545] tabular-nums">
                {payment.paymentDate}
              </span>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-[#DCE5F0] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4C627C]">Student Name</dt>
              <dd className="font-semibold text-[#0B2545] text-right">{payment.studentName}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4C627C]">Registration ID</dt>
              <dd className="font-mono text-xs font-medium text-[#0B2545] tabular-nums">{payment.studentRegNumber}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4C627C]">Section</dt>
              <dd className="font-medium text-[#0B2545] text-right">{SECTIONS[payment.section].label}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4C627C]">Academic Term</dt>
              <dd className="font-medium text-[#0B2545] text-right">
                {payment.term} · {payment.academicYear}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4C627C]">Payment Method</dt>
              <dd className="font-medium text-[#0B2545]">{PAYMENT_METHOD_LABELS[payment.paymentMethod]}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4C627C]">Payer / Guardian</dt>
              <dd className="font-medium text-[#0B2545] text-right">{payment.payerName || '—'}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#4C627C]">Recorded By</dt>
              <dd className="font-medium text-[#0B2545] text-right">{payment.recordedByName}</dd>
            </div>
            {student && (
              <>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4C627C]">Total Term Fee</dt>
                  <dd className="font-mono font-medium text-[#0B2545] tabular-nums">{formatNaira(student.termFee)}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#4C627C]">Remaining Balance</dt>
                  <dd
                    className={`font-mono font-semibold tabular-nums ${
                      student.balance > 0 ? 'text-[#B91C1C]' : 'text-[#0B2545]'
                    }`}
                  >
                    {student.balance > 0 ? formatNaira(student.balance) : 'Paid in Full (₦0)'}
                  </dd>
                </div>
              </>
            )}
            {payment.notes && (
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#4C627C]">Notes</dt>
                <dd className="text-[#0B2545] text-right max-w-xs">{payment.notes}</dd>
              </div>
            )}
          </dl>

          <div className="mt-5 px-5 py-4 bg-[#0B2545] text-white rounded-lg flex items-center justify-between gap-4">
            <span className="text-xs font-medium text-[#DCEAF7]">Amount Received</span>
            <span className="font-mono text-2xl font-semibold tabular-nums">{formatNaira(payment.amount)}</span>
          </div>

          <div className="mt-6 flex items-end justify-between gap-6 pt-2">
            <div className="text-center">
              {!sealErr && (
                <img
                  src={SCHOOL_IDENTITY.sealPath}
                  alt="Official Verification Seal"
                  referrerPolicy="no-referrer"
                  onError={() => setSealErr(true)}
                  className="w-16 h-16 mx-auto object-contain opacity-90"
                />
              )}
              <p className="text-[11px] text-[#4C627C] mt-1">Official Verification Seal</p>
            </div>
            <div className="w-48 text-right">
              <div className="border-b border-[#0B2545] h-10" />
              <p className="text-[11px] text-[#4C627C] mt-1.5">Bursar Signature</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
