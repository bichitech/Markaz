import { useMemo, useState } from 'react';
import { Plus, Printer, Search, Trash2 } from 'lucide-react';
import {
  formatNaira,
  type Payment,
  PaymentMethod,
  PAYMENT_METHOD_LABELS,
  SectionId,
  SECTION_LIST,
  SECTIONS,
} from '../types/school';

interface PaymentsLedgerViewProps {
  payments: Payment[];
  isAdmin: boolean;
  lockedSection?: SectionId;
  onRecordPayment: () => void;
  onViewReceipt: (payment: Payment) => void;
  onVoidPayment: (payment: Payment) => Promise<void>;
}

export function PaymentsLedgerView({
  payments,
  isAdmin,
  lockedSection,
  onRecordPayment,
  onViewReceipt,
  onVoidPayment,
}: PaymentsLedgerViewProps) {
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState<SectionId | 'all'>(lockedSection || 'all');
  const [methodFilter, setMethodFilter] = useState<PaymentMethod | 'all'>('all');
  const [confirmVoidId, setConfirmVoidId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (lockedSection && p.section !== lockedSection) return false;
      if (!lockedSection && sectionFilter !== 'all' && p.section !== sectionFilter) return false;
      if (methodFilter !== 'all' && p.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return (
        p.receiptNumber.toLowerCase().includes(q) ||
        p.studentName.toLowerCase().includes(q) ||
        p.studentRegNumber.toLowerCase().includes(q) ||
        p.paymentDate.includes(q) ||
        p.recordedByName.toLowerCase().includes(q)
      );
    });
  }, [payments, lockedSection, sectionFilter, methodFilter, search]);

  const totalAmount = useMemo(
    () => filtered.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [filtered]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2545]">Fee Payments &amp; Receipts</h1>
          <p className="text-sm text-[#4C627C] mt-0.5 tabular-nums">
            {filtered.length} verified receipts · {formatNaira(totalAmount)} total collected
          </p>
        </div>
        <button
          type="button"
          onClick={onRecordPayment}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Record Fee Payment
        </button>
      </div>

      <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4C627C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt number, student name, reg ID, or date..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2563EB]/30"
          />
        </div>

        {isAdmin && !lockedSection && (
          <select
            aria-label="Filter section"
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value as SectionId | 'all')}
            className="min-h-[40px] px-3 py-2 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
          >
            <option value="all">All Sections</option>
            {SECTION_LIST.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.shortLabel}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filter payment method"
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value as PaymentMethod | 'all')}
          className="min-h-[40px] px-3 py-2 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
        >
          <option value="all">All Methods</option>
          {Object.entries(PAYMENT_METHOD_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE5F0] rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-[#0B2545]">No receipts found</p>
          <p className="text-xs text-[#4C627C] mt-1">
            Record a fee payment to generate an official receipt number and verify it in the ledger.
          </p>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map((p) => (
              <div key={p.id} className="bg-white border border-[#DCE5F0] rounded-xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-[#0B2545] tabular-nums">{p.receiptNumber}</p>
                    <p className="text-sm font-semibold text-[#0B2545] mt-0.5 truncate">{p.studentName}</p>
                  </div>
                  <p className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums shrink-0">
                    {formatNaira(p.amount)}
                  </p>
                </div>
                <p className="text-xs text-[#4C627C]">
                  {SECTIONS[p.section].shortLabel} · {p.paymentDate} · {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#DCE5F0]">
                  <span className="text-xs text-[#4C627C] truncate">By {p.recordedByName}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewReceipt(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] bg-[#EEF4FB] rounded-md cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Receipt
                    </button>
                    {isAdmin && (
                      confirmVoidId === p.id ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await onVoidPayment(p);
                            setConfirmVoidId(null);
                          }}
                          className="px-2 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] rounded-md cursor-pointer"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label="Void payment"
                          onClick={() => setConfirmVoidId(p.id)}
                          className="p-1.5 text-[#4C627C] hover:text-[#B91C1C] rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
                  <tr>
                    <th className="text-left px-6 py-3 whitespace-nowrap">Receipt No.</th>
                    <th className="text-left px-4 py-3 whitespace-nowrap">Date</th>
                    <th className="text-left px-4 py-3 whitespace-nowrap">Student</th>
                    {!lockedSection && <th className="text-left px-4 py-3 whitespace-nowrap">Section</th>}
                    <th className="text-left px-4 py-3 whitespace-nowrap">Method</th>
                    <th className="text-left px-4 py-3 whitespace-nowrap">Recorded By</th>
                    <th className="text-right px-4 py-3 whitespace-nowrap">Amount</th>
                    <th className="text-right px-6 py-3 whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5F0]">
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F4F7FB] transition-colors">
                      <td className="px-6 py-3 font-mono text-xs font-semibold text-[#0B2545] tabular-nums whitespace-nowrap">
                        {p.receiptNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#4C627C] tabular-nums whitespace-nowrap">
                        {p.paymentDate}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0B2545] whitespace-nowrap">{p.studentName}</p>
                        <p className="font-mono text-xs text-[#4C627C] tabular-nums">{p.studentRegNumber}</p>
                      </td>
                      {!lockedSection && (
                        <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">
                          {SECTIONS[p.section].shortLabel}
                        </td>
                      )}
                      <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">
                        {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">
                        {p.recordedByName}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#0B2545] tabular-nums whitespace-nowrap">
                        {formatNaira(p.amount)}
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] bg-[#EEF4FB] rounded-md hover:bg-[#DCEAF7] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Receipt
                          </button>
                          {isAdmin &&
                            (confirmVoidId === p.id ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onVoidPayment(p);
                                  setConfirmVoidId(null);
                                }}
                                className="px-2 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] cursor-pointer"
                              >
                                Confirm Void
                              </button>
                            ) : (
                              <button
                                type="button"
                                aria-label="Void payment"
                                onClick={() => setConfirmVoidId(p.id)}
                                className="p-1.5 text-[#4C627C] hover:text-[#B91C1C] rounded-md hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
