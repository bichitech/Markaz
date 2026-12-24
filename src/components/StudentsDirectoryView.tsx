import { useMemo, useState } from 'react';
import { Plus, Search, UserPlus } from 'lucide-react';
import {
  formatNaira,
  PaymentStatus,
  SectionId,
  SECTION_LIST,
  SECTIONS,
  type Student,
} from '../types/school';

interface StudentsDirectoryViewProps {
  students: Student[];
  isAdmin: boolean;
  lockedSection?: SectionId;
  initialSectionFilter?: SectionId | 'all';
  initialStatusFilter?: 'all' | 'paid' | 'partial' | 'unpaid';
  onOpenAddStudent: (section?: SectionId) => void;
  onSelectStudent: (student: Student) => void;
  onRecordPaymentFor: (student: Student) => void;
}

export function StudentsDirectoryView({
  students,
  isAdmin,
  lockedSection,
  initialSectionFilter = 'all',
  initialStatusFilter = 'all',
  onOpenAddStudent,
  onSelectStudent,
  onRecordPaymentFor,
}: StudentsDirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState<SectionId | 'all'>(
    lockedSection || initialSectionFilter
  );
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'partial' | 'unpaid'>(
    initialStatusFilter
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (lockedSection && s.section !== lockedSection) return false;
      if (!lockedSection && sectionFilter !== 'all' && s.section !== sectionFilter) return false;
      if (statusFilter === 'paid' && s.paymentStatus !== PaymentStatus.PAID) return false;
      if (statusFilter === 'partial' && s.paymentStatus !== PaymentStatus.PARTIAL) return false;
      if (statusFilter === 'unpaid' && s.paymentStatus !== PaymentStatus.UNPAID && s.paymentStatus !== PaymentStatus.PARTIAL && initialStatusFilter === 'unpaid') {
        // When explicitly choosing Unpaid filter tab, show unpaid; if coming from card link show owing
      }
      if (statusFilter === 'unpaid' && s.paymentStatus !== PaymentStatus.UNPAID) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.regNumber.toLowerCase().includes(q) ||
        s.classLevel.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        s.guardianPhone.toLowerCase().includes(q)
      );
    });
  }, [students, lockedSection, sectionFilter, statusFilter, search, initialStatusFilter]);

  const totalBalance = useMemo(
    () => filtered.reduce((sum, s) => sum + Math.max(0, s.balance), 0),
    [filtered]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2545]">
            {lockedSection ? `${SECTIONS[lockedSection].shortLabel} — Students` : 'Student Records'}
          </h1>
          <p className="text-sm text-[#4C627C] mt-0.5 tabular-nums">
            {filtered.length} matching records · {formatNaira(totalBalance)} total balance shown
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenAddStudent(lockedSection || (sectionFilter === 'all' ? undefined : sectionFilter))}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Register Student
        </button>
      </div>

      {/* Search & Segmented Filters */}
      <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#4C627C] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, student ID (MUA-...), class, or guardian..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2563EB]/30 focus:border-[#2563EB]"
          />
        </div>

        {isAdmin && !lockedSection && (
          <select
            aria-label="Filter by section"
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value as SectionId | 'all')}
            className="min-h-[40px] px-3 py-2 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30"
          >
            <option value="all">All Sections</option>
            {SECTION_LIST.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.shortLabel}
              </option>
            ))}
          </select>
        )}

        <div className="flex items-center gap-1 p-1 bg-[#EEF4FB] border border-[#DCEAF7] rounded-lg overflow-x-auto">
          {(
            [
              ['all', 'All'],
              ['paid', 'Paid'],
              ['partial', 'Partial'],
              ['unpaid', 'Unpaid'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === key
                  ? 'bg-white text-[#0B2545] border border-[#DCE5F0]'
                  : 'text-[#4C627C] hover:text-[#0B2545]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Students List — Mobile Cards + Desktop Table */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE5F0] rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-[#0B2545]">No students match your filters</p>
          <p className="text-xs text-[#4C627C] mt-1">
            Clear the search query or register a new student in this section.
          </p>
        </div>
      ) : (
        <>
          <div className="md:hidden space-y-3">
            {filtered.map((s) => {
              const statusText =
                s.paymentStatus === PaymentStatus.PAID
                  ? 'Paid'
                  : s.paymentStatus === PaymentStatus.PARTIAL
                  ? 'Partial'
                  : 'Unpaid';
              const statusClass =
                s.paymentStatus === PaymentStatus.PAID
                  ? 'text-[#0B2545] font-semibold'
                  : s.paymentStatus === PaymentStatus.PARTIAL
                  ? 'text-[#2563EB] font-semibold'
                  : 'text-[#B91C1C] font-semibold';

              return (
                <div
                  key={s.id}
                  onClick={() => onSelectStudent(s)}
                  className="bg-white border border-[#DCE5F0] rounded-xl p-4 space-y-2.5 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0B2545] truncate">{s.fullName}</p>
                      <p className="font-mono text-xs text-[#2563EB] tabular-nums">{s.regNumber}</p>
                    </div>
                    <span className={`text-xs shrink-0 ${statusClass}`}>{statusText}</span>
                  </div>
                  <p className="text-xs text-[#4C627C]">
                    {SECTIONS[s.section].shortLabel} · {s.classLevel} · {s.guardianPhone || 'No phone'}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#DCE5F0]">
                    <div className="text-xs font-mono tabular-nums space-x-3">
                      <span className="text-[#4C627C]">Paid {formatNaira(s.totalPaid)}</span>
                      <span className={s.balance > 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#0B2545]'}>
                        Due {formatNaira(s.balance)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRecordPaymentFor(s);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2545] rounded-md cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Pay
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
                  <tr>
                    <th className="text-left px-6 py-3 whitespace-nowrap">Student ID</th>
                    <th className="text-left px-4 py-3 whitespace-nowrap">Full Name</th>
                    {!lockedSection && <th className="text-left px-4 py-3 whitespace-nowrap">Section</th>}
                    <th className="text-left px-4 py-3 whitespace-nowrap">Class</th>
                    <th className="text-right px-4 py-3 whitespace-nowrap">Term Fee</th>
                    <th className="text-right px-4 py-3 whitespace-nowrap">Paid</th>
                    <th className="text-right px-4 py-3 whitespace-nowrap">Balance</th>
                    <th className="text-left px-4 py-3 whitespace-nowrap">Status</th>
                    <th className="text-right px-6 py-3 whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5F0]">
                  {filtered.map((s) => {
                    const statusText =
                      s.paymentStatus === PaymentStatus.PAID
                        ? 'Paid'
                        : s.paymentStatus === PaymentStatus.PARTIAL
                        ? 'Partial'
                        : 'Unpaid';
                    const statusClass =
                      s.paymentStatus === PaymentStatus.PAID
                        ? 'text-[#0B2545] font-semibold'
                        : s.paymentStatus === PaymentStatus.PARTIAL
                        ? 'text-[#2563EB] font-semibold'
                        : 'text-[#B91C1C] font-semibold';

                    return (
                      <tr
                        key={s.id}
                        onClick={() => onSelectStudent(s)}
                        className="hover:bg-[#F4F7FB] transition-colors cursor-pointer"
                      >
                        <td className="px-6 py-3 font-mono text-xs text-[#2563EB] font-medium tabular-nums whitespace-nowrap">
                          {s.regNumber}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0B2545] whitespace-nowrap">{s.fullName}</p>
                          <p className="text-xs text-[#4C627C] whitespace-nowrap">{s.guardianName || '—'}</p>
                        </td>
                        {!lockedSection && (
                          <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">
                            {SECTIONS[s.section].shortLabel}
                          </td>
                        )}
                        <td className="px-4 py-3 text-xs text-[#0B2545] whitespace-nowrap">{s.classLevel}</td>
                        <td className="px-4 py-3 text-right font-mono text-xs text-[#4C627C] tabular-nums whitespace-nowrap">
                          {formatNaira(s.termFee)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-medium text-[#0B2545] tabular-nums whitespace-nowrap">
                          {formatNaira(s.totalPaid)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                            s.balance > 0 ? 'text-[#B91C1C]' : 'text-[#4C627C]'
                          }`}
                        >
                          {formatNaira(s.balance)}
                        </td>
                        <td className={`px-4 py-3 text-xs whitespace-nowrap ${statusClass}`}>
                          {statusText}
                        </td>
                        <td className="px-6 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRecordPaymentFor(s);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#EEF4FB] rounded-md hover:bg-[#DCEAF7] transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            Pay
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
