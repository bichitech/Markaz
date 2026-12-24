import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Database, FileSpreadsheet, Plus, Printer, UserPlus } from 'lucide-react';
import {
  computeSectionMetrics,
  formatNaira,
  formatNairaCompact,
  type Payment,
  PAYMENT_METHOD_LABELS,
  SCHOOL_IDENTITY,
  type SchoolSettings,
  SectionId,
  SECTION_LIST,
  SECTIONS,
  type Student,
} from '../types/school';

interface OverviewDashboardProps {
  mode: 'school' | SectionId;
  students: Student[];
  payments: Payment[];
  settings: SchoolSettings;
  isAdmin: boolean;
  onSelectSection: (section: SectionId) => void;
  onOpenAddStudent: (section?: SectionId) => void;
  onOpenRecordPayment: (section?: SectionId) => void;
  onViewReceipt: (payment: Payment) => void;
  onViewReports: () => void;
  onLoadSampleData?: () => Promise<void>;
  onOpenFilteredStudents?: (section: SectionId | 'all', status: 'all' | 'paid' | 'unpaid') => void;
}

export function OverviewDashboard({
  mode,
  students,
  payments,
  settings,
  isAdmin,
  onSelectSection,
  onOpenAddStudent,
  onOpenRecordPayment,
  onViewReceipt,
  onViewReports,
  onLoadSampleData,
  onOpenFilteredStudents,
}: OverviewDashboardProps) {
  const [seeding, setSeeding] = useState(false);
  const [emblemError, setEmblemError] = useState(false);

  const isSchoolMode = mode === 'school';
  const scopedStudents = useMemo(
    () => (isSchoolMode ? students : students.filter((s) => s.section === mode)),
    [students, mode, isSchoolMode]
  );
  const scopedPayments = useMemo(
    () => (isSchoolMode ? payments : payments.filter((p) => p.section === mode)),
    [payments, mode, isSchoolMode]
  );

  const allSectionMetrics = useMemo(
    () => SECTION_LIST.map((s) => computeSectionMetrics(students, payments, s.id)),
    [students, payments]
  );

  const activeMetrics = useMemo(() => {
    if (!isSchoolMode) {
      return computeSectionMetrics(students, payments, mode);
    }
    const totalStudents = allSectionMetrics.reduce((s, m) => s + m.totalStudents, 0);
    const paidStudents = allSectionMetrics.reduce((s, m) => s + m.paidStudents, 0);
    const partialStudents = allSectionMetrics.reduce((s, m) => s + m.partialStudents, 0);
    const unpaidStudents = allSectionMetrics.reduce((s, m) => s + m.unpaidStudents, 0);
    const totalRevenue = allSectionMetrics.reduce((s, m) => s + m.totalRevenue, 0);
    const expectedRevenue = allSectionMetrics.reduce((s, m) => s + m.expectedRevenue, 0);
    const outstandingFees = allSectionMetrics.reduce((s, m) => s + m.outstandingFees, 0);
    const collectionRate =
      expectedRevenue > 0 ? Math.min(100, Math.round((totalRevenue / expectedRevenue) * 100)) : 0;
    return {
      totalStudents,
      paidStudents,
      partialStudents,
      unpaidStudents,
      totalRevenue,
      expectedRevenue,
      outstandingFees,
      collectionRate,
    };
  }, [isSchoolMode, mode, students, payments, allSectionMetrics]);

  const sectionChartData = useMemo(
    () =>
      allSectionMetrics.map((m) => ({
        name: SECTIONS[m.section].shortLabel,
        Collected: m.totalRevenue,
        Outstanding: m.outstandingFees,
      })),
    [allSectionMetrics]
  );

  const monthlyChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of scopedPayments) {
      const month = p.paymentDate.slice(0, 7);
      map.set(month, (map.get(month) || 0) + p.amount);
    }
    const entries = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    return entries.map(([ym, total]) => {
      const [y, m] = ym.split('-');
      const d = new Date(Number(y), Number(m) - 1, 1);
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      return { month: label, Revenue: total };
    });
  }, [scopedPayments]);

  const recentPayments = scopedPayments.slice(0, 6);

  async function handleSeed() {
    if (!onLoadSampleData) return;
    setSeeding(true);
    try {
      await onLoadSampleData();
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Institutional Header Banner */}
      <div className="bg-[#0B2545] text-white rounded-xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          {!emblemError ? (
            <img
              src={SCHOOL_IDENTITY.emblemPath}
              alt={SCHOOL_IDENTITY.englishName}
              referrerPolicy="no-referrer"
              onError={() => setEmblemError(true)}
              className="w-14 h-14 rounded-full object-cover bg-white border-2 border-[#DCEAF7]/60 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-white text-[#0B2545] flex items-center justify-center font-bold text-sm shrink-0">
              MUA
            </div>
          )}
          <div>
            {isSchoolMode ? (
              <>
                <p className="font-arabic text-2xl sm:text-3xl font-bold leading-tight text-white">
                  {settings.schoolNameAr || SCHOOL_IDENTITY.arabicName}
                </p>
                <p className="text-sm text-[#DCEAF7] mt-0.5">
                  {settings.address || SCHOOL_IDENTITY.address}
                </p>
              </>
            ) : (
              <>
                <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-white">
                  {SECTIONS[mode].label}
                </h1>
                <p className="text-sm text-[#DCEAF7] mt-0.5">
                  {SECTIONS[mode].schedule} · Default term fee {formatNaira(
                    mode === SectionId.WESTERN
                      ? settings.westernFee
                      : mode === SectionId.HADDA_FRI_SUN
                      ? settings.haddaFriSunFee
                      : settings.haddaSatWedFee
                  )}
                </p>
              </>
            )}
            <p className="text-xs text-[#BFD7F0] mt-1.5">
              {settings.currentTerm} · Session {settings.academicYear}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAddStudent(isSchoolMode ? undefined : mode)}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0B2545] bg-[#DCEAF7] rounded-lg hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Register Student
          </button>
          <button
            type="button"
            onClick={() => onOpenRecordPayment(isSchoolMode ? undefined : mode)}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Record Payment
          </button>
        </div>
      </div>

      {/* Empty Database Prompt for Admin */}
      {isSchoolMode && students.length === 0 && (
        <div className="bg-[#EEF4FB] border border-[#DCEAF7] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#0B2545]">Central database is ready</h2>
            <p className="text-sm text-[#4C627C] mt-1">
              Register your first student or load 9 illustrative sample student records (3 per section) to preview automatic calculations, receipts, and reports.
            </p>
          </div>
          {isAdmin && !settings.seeded && onLoadSampleData && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-4 h-4" />
              {seeding ? 'Loading Sample Records...' : 'Load Sample Records'}
            </button>
          )}
        </div>
      )}

      {/* Primary 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE5F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#4C627C]">Total Students</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#0B2545] tabular-nums">
            {activeMetrics.totalStudents.toLocaleString('en-NG')}
          </p>
          <p className="mt-2 text-xs text-[#4C627C]">
            {isSchoolMode ? 'Combined across 3 sections' : SECTIONS[mode].schedule}
          </p>
        </div>

        <div className="bg-white border border-[#DCE5F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#4C627C]">Total Revenue</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#0B2545] tabular-nums">
            {formatNairaCompact(activeMetrics.totalRevenue)}
          </p>
          <p className="mt-2 font-mono text-xs text-[#2563EB] tabular-nums">
            {formatNaira(activeMetrics.totalRevenue)} · {activeMetrics.collectionRate}% collected
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenFilteredStudents?.(isSchoolMode ? 'all' : mode, 'paid')}
          className="text-left bg-white border border-[#DCE5F0] rounded-xl p-5 hover:border-[#2563EB] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#4C627C]">Paid Students</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#2563EB] tabular-nums">
            {activeMetrics.paidStudents.toLocaleString('en-NG')}
          </p>
          <p className="mt-2 text-xs text-[#4C627C]">
            {activeMetrics.partialStudents > 0
              ? `${activeMetrics.partialStudents} partial payment`
              : 'Settled in full'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenFilteredStudents?.(isSchoolMode ? 'all' : mode, 'unpaid')}
          className="text-left bg-white border border-[#DCE5F0] rounded-xl p-5 hover:border-[#B91C1C] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#4C627C]">Unpaid &amp; Outstanding</p>
          <p className="mt-2 font-mono text-3xl font-semibold text-[#B91C1C] tabular-nums">
            {(activeMetrics.unpaidStudents + activeMetrics.partialStudents).toLocaleString('en-NG')}
          </p>
          <p className="mt-2 font-mono text-xs text-[#B91C1C] tabular-nums">
            {formatNaira(activeMetrics.outstandingFees)} outstanding
          </p>
        </button>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#DCE5F0] rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0B2545]">
                {isSchoolMode ? 'Revenue vs Outstanding Fees by Section' : 'Monthly Fee Collection Trend'}
              </h2>
              <p className="text-xs text-[#4C627C] mt-0.5">
                {isSchoolMode
                  ? 'Automatic combined calculation from live bursar entries'
                  : `Recorded fee payments in ${SECTIONS[mode].shortLabel}`}
              </p>
            </div>
            <button
              type="button"
              onClick={onViewReports}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#0B2545] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Reports
            </button>
          </div>

          <div className="h-[260px] w-full">
            {isSchoolMode ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sectionChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6EEF7" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4C627C' }} axisLine={{ stroke: '#DCE5F0' }} />
                  <YAxis
                    tickFormatter={(v) => formatNairaCompact(Number(v))}
                    tick={{ fontSize: 11, fill: '#4C627C' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => formatNaira(Number(value))}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #DCE5F0',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Collected" fill="#0B2545" radius={[4, 4, 0, 0]} maxBarSize={48} />
                  <Bar dataKey="Outstanding" fill="#B91C1C" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            ) : monthlyChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6EEF7" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#4C627C' }} axisLine={{ stroke: '#DCE5F0' }} />
                  <YAxis
                    tickFormatter={(v) => formatNairaCompact(Number(v))}
                    tick={{ fontSize: 11, fill: '#4C627C' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => formatNaira(Number(value))}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #DCE5F0', fontSize: '12px' }}
                  />
                  <Bar dataKey="Revenue" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg text-sm text-[#4C627C]">
                No payments recorded in this section yet.
              </div>
            )}
          </div>
        </div>

        {/* Section Breakdown List (School Mode) OR Quick Fee Summary (Section Mode) */}
        <div className="lg:col-span-5 bg-white border border-[#DCE5F0] rounded-xl p-6 flex flex-col">
          <h2 className="text-base font-bold text-[#0B2545]">
            {isSchoolMode ? 'Three Educational Sections' : 'Section Fee Breakdown'}
          </h2>
          <p className="text-xs text-[#4C627C] mt-0.5 mb-4">
            {isSchoolMode ? 'Open a section to manage its students and fees' : 'Live counts updated as bursars save payments'}
          </p>

          {isSchoolMode ? (
            <div className="divide-y divide-[#DCE5F0] flex-1">
              {allSectionMetrics.map((m) => (
                <button
                  key={m.section}
                  type="button"
                  onClick={() => onSelectSection(m.section)}
                  className="w-full py-4 text-left hover:bg-[#F4F7FB] -mx-2 px-2 rounded-lg transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B2545] truncate">
                      {SECTIONS[m.section].label}
                    </p>
                    <p className="text-xs text-[#4C627C] mt-1 tabular-nums">
                      {m.totalStudents} students · {m.paidStudents} paid ·{' '}
                      <span className={m.unpaidStudents + m.partialStudents > 0 ? 'text-[#B91C1C] font-medium' : ''}>
                        {m.unpaidStudents + m.partialStudents} owing
                      </span>
                    </p>
                  </div>
                  <div className="text-right shrink-0 flex items-center gap-3">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums">
                        {formatNaira(m.totalRevenue)}
                      </p>
                      <p className="font-mono text-xs text-[#B91C1C] tabular-nums">
                        {m.outstandingFees > 0 ? `${formatNaira(m.outstandingFees)} due` : '₦0 due'}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#4C627C]" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3 text-sm divide-y divide-[#DCE5F0]">
                <div className="pb-3 flex justify-between">
                  <span className="text-[#4C627C]">Registered Students</span>
                  <span className="font-mono font-semibold text-[#0B2545] tabular-nums">{activeMetrics.totalStudents}</span>
                </div>
                <div className="pb-3 flex justify-between">
                  <span className="text-[#4C627C]">Paid in Full</span>
                  <span className="font-mono font-semibold text-[#2563EB] tabular-nums">{activeMetrics.paidStudents}</span>
                </div>
                <div className="pb-3 flex justify-between">
                  <span className="text-[#4C627C]">Partial Payments</span>
                  <span className="font-mono font-semibold text-[#0B2545] tabular-nums">{activeMetrics.partialStudents}</span>
                </div>
                <div className="pb-3 flex justify-between">
                  <span className="text-[#4C627C]">Not Paid</span>
                  <span className="font-mono font-semibold text-[#B91C1C] tabular-nums">{activeMetrics.unpaidStudents}</span>
                </div>
                <div className="pb-3 flex justify-between">
                  <span className="text-[#4C627C]">Expected Section Revenue</span>
                  <span className="font-mono font-semibold text-[#0B2545] tabular-nums">
                    {formatNaira(activeMetrics.expectedRevenue)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4C627C]">Collection Progress</span>
                  <span className="font-mono font-semibold text-[#0B2545] tabular-nums">
                    {activeMetrics.collectionRate}%
                  </span>
                </div>
              </div>
              <div className="h-2.5 bg-[#EEF4FB] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#2563EB] transition-all"
                  style={{ width: `${activeMetrics.collectionRate}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Recent Payments Ledger */}
      <div className="bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE5F0] flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#0B2545]">Recent Fee Payments</h2>
            <p className="text-xs text-[#4C627C] mt-0.5">
              Verified entries with unique official receipt numbers
            </p>
          </div>
          <span className="text-xs font-mono text-[#4C627C] tabular-nums">
            {scopedPayments.length} total
          </span>
        </div>

        {recentPayments.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#0B2545]">No fee payments recorded yet</p>
            <p className="text-xs text-[#4C627C] mt-1">
              Use the Record Payment button above to issue your first official school receipt.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
                <tr>
                  <th className="text-left px-6 py-3 whitespace-nowrap">Receipt No.</th>
                  <th className="text-left px-4 py-3 whitespace-nowrap">Student</th>
                  {isSchoolMode && <th className="text-left px-4 py-3 whitespace-nowrap">Section</th>}
                  <th className="text-left px-4 py-3 whitespace-nowrap">Date</th>
                  <th className="text-left px-4 py-3 whitespace-nowrap">Method</th>
                  <th className="text-right px-4 py-3 whitespace-nowrap">Amount</th>
                  <th className="text-right px-6 py-3 whitespace-nowrap">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5F0]">
                {recentPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#F4F7FB] transition-colors">
                    <td className="px-6 py-3 font-mono text-xs font-semibold text-[#0B2545] tabular-nums whitespace-nowrap">
                      {p.receiptNumber}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0B2545] whitespace-nowrap">{p.studentName}</p>
                      <p className="font-mono text-xs text-[#4C627C] tabular-nums">{p.studentRegNumber}</p>
                    </td>
                    {isSchoolMode && (
                      <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">
                        {SECTIONS[p.section].shortLabel}
                      </td>
                    )}
                    <td className="px-4 py-3 font-mono text-xs text-[#4C627C] tabular-nums whitespace-nowrap">
                      {p.paymentDate}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">
                      {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-[#0B2545] tabular-nums whitespace-nowrap">
                      {formatNaira(p.amount)}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewReceipt(p)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#0B2545] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
