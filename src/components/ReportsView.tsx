import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileSpreadsheet } from 'lucide-react';
import { exportFinancialReportExcel, exportFinancialReportPDF } from '../lib/exportService';
import {
  AcademicTerm,
  computeSectionMetrics,
  formatNaira,
  formatNairaCompact,
  type Payment,
  PaymentStatus,
  type SchoolSettings,
  SectionId,
  SECTION_LIST,
  SECTIONS,
  type Student,
  TERMS,
} from '../types/school';

interface ReportsViewProps {
  students: Student[];
  payments: Payment[];
  settings: SchoolSettings;
  isAdmin: boolean;
  lockedSection?: SectionId;
}

type ReportPeriod = 'monthly' | 'termly' | 'yearly';

export function ReportsView({
  students,
  payments,
  settings,
  isAdmin,
  lockedSection,
}: ReportsViewProps) {
  const [period, setPeriod] = useState<ReportPeriod>('termly');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedTerm, setSelectedTerm] = useState<AcademicTerm>(settings.currentTerm);
  const [selectedYear, setSelectedYear] = useState(settings.academicYear);
  const [sectionScope, setSectionScope] = useState<SectionId | 'all'>(lockedSection || 'all');

  const scopedStudents = useMemo(() => {
    return sectionScope === 'all' ? students : students.filter((s) => s.section === sectionScope);
  }, [students, sectionScope]);

  const scopedPayments = useMemo(() => {
    return payments.filter((p) => {
      if (sectionScope !== 'all' && p.section !== sectionScope) return false;
      if (period === 'monthly') return p.paymentDate.startsWith(selectedMonth);
      if (period === 'termly') return p.term === selectedTerm && p.academicYear === selectedYear;
      return p.academicYear === selectedYear;
    });
  }, [payments, sectionScope, period, selectedMonth, selectedTerm, selectedYear]);

  const sectionsToInclude: SectionId[] =
    sectionScope === 'all' ? SECTION_LIST.map((s) => s.id) : [sectionScope];

  const metrics = useMemo(
    () => sectionsToInclude.map((sec) => computeSectionMetrics(scopedStudents, scopedPayments, sec)),
    [sectionsToInclude, scopedStudents, scopedPayments]
  );

  const combined = useMemo(() => {
    const totalStudents = metrics.reduce((a, b) => a + b.totalStudents, 0);
    const paidStudents = metrics.reduce((a, b) => a + b.paidStudents, 0);
    const partialStudents = metrics.reduce((a, b) => a + b.partialStudents, 0);
    const unpaidStudents = metrics.reduce((a, b) => a + b.unpaidStudents, 0);
    const totalRevenue = metrics.reduce((a, b) => a + b.totalRevenue, 0);
    const expectedRevenue = metrics.reduce((a, b) => a + b.expectedRevenue, 0);
    const outstandingFees = metrics.reduce((a, b) => a + b.outstandingFees, 0);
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
  }, [metrics]);

  const unpaidStudents = useMemo(
    () => scopedStudents.filter((s) => s.paymentStatus !== PaymentStatus.PAID),
    [scopedStudents]
  );

  const periodLabel =
    period === 'monthly'
      ? selectedMonth
      : period === 'termly'
      ? `${selectedTerm} (${selectedYear})`
      : `Full Session ${selectedYear}`;

  const reportTitle =
    sectionScope === 'all' ? 'School-Wide Financial Report' : `${SECTIONS[sectionScope].shortLabel} Report`;

  const monthlySeries = useMemo(() => {
    const byMonth = new Map<string, number>();
    for (const p of scopedPayments) {
      const m = p.paymentDate.slice(0, 7);
      byMonth.set(m, (byMonth.get(m) || 0) + p.amount);
    }
    return Array.from(byMonth.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([ym, revenue]) => ({ month: ym, Revenue: revenue }));
  }, [scopedPayments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2545]">Financial Reports &amp; Exports</h1>
          <p className="text-sm text-[#4C627C] mt-0.5">
            {reportTitle} · {periodLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              exportFinancialReportExcel({
                title: reportTitle,
                periodLabel,
                academicYear: settings.academicYear,
                metrics,
                students: scopedStudents,
                payments: scopedPayments,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0B2545] bg-white border border-[#C3D2E3] rounded-lg hover:bg-[#EEF4FB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() =>
              exportFinancialReportPDF({
                title: reportTitle,
                periodLabel,
                academicYear: settings.academicYear,
                metrics,
                payments: scopedPayments,
                unpaidStudents,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B2545] rounded-lg hover:bg-[#133B6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export PDF (.pdf)
          </button>
        </div>
      </div>

      {/* Period & Section Controls */}
      <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EEF4FB] border border-[#DCEAF7] rounded-lg">
          {(['monthly', 'termly', 'yearly'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                period === p
                  ? 'bg-white text-[#0B2545] border border-[#DCE5F0]'
                  : 'text-[#4C627C] hover:text-[#0B2545]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        {period === 'monthly' && (
          <input
            type="month"
            aria-label="Select month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="min-h-[38px] px-3 py-1.5 text-xs font-mono bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
          />
        )}

        {period === 'termly' && (
          <select
            aria-label="Select term"
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value as AcademicTerm)}
            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        )}

        {(period === 'termly' || period === 'yearly') && (
          <input
            type="text"
            aria-label="Academic session"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            placeholder="2026/2027"
            className="w-28 min-h-[38px] px-3 py-1.5 text-xs font-mono bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
          />
        )}

        {isAdmin && !lockedSection && (
          <select
            aria-label="Report section"
            value={sectionScope}
            onChange={(e) => setSectionScope(e.target.value as SectionId | 'all')}
            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg ml-auto"
          >
            <option value="all">All Three Sections</option>
            {SECTION_LIST.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.shortLabel}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Report KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCE5F0] rounded-xl p-5">
          <p className="text-xs text-[#4C627C]">Revenue ({period})</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0B2545] tabular-nums">
            {formatNaira(combined.totalRevenue)}
          </p>
        </div>
        <div className="bg-white border border-[#DCE5F0] rounded-xl p-5">
          <p className="text-xs text-[#4C627C]">Outstanding Fees</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#B91C1C] tabular-nums">
            {formatNaira(combined.outstandingFees)}
          </p>
        </div>
        <div className="bg-white border border-[#DCE5F0] rounded-xl p-5">
          <p className="text-xs text-[#4C627C]">Payments Logged</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#2563EB] tabular-nums">
            {scopedPayments.length}
          </p>
        </div>
        <div className="bg-white border border-[#DCE5F0] rounded-xl p-5">
          <p className="text-xs text-[#4C627C]">Collection Rate</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#0B2545] tabular-nums">
            {combined.collectionRate}%
          </p>
        </div>
      </div>

      {/* Section Summary Matrix */}
      <div className="bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE5F0]">
          <h2 className="text-base font-bold text-[#0B2545]">Section Breakdown Table</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
              <tr>
                <th className="text-left px-6 py-3 whitespace-nowrap">Section</th>
                <th className="text-right px-4 py-3 whitespace-nowrap">Students</th>
                <th className="text-right px-4 py-3 whitespace-nowrap">Paid</th>
                <th className="text-right px-4 py-3 whitespace-nowrap">Partial</th>
                <th className="text-right px-4 py-3 whitespace-nowrap">Unpaid</th>
                <th className="text-right px-4 py-3 whitespace-nowrap">Collected</th>
                <th className="text-right px-6 py-3 whitespace-nowrap">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE5F0]">
              {metrics.map((m) => (
                <tr key={m.section}>
                  <td className="px-6 py-3.5 font-medium text-[#0B2545] whitespace-nowrap">
                    {SECTIONS[m.section].label}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">{m.totalStudents}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#2563EB] tabular-nums">{m.paidStudents}</td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">{m.partialStudents}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#B91C1C] tabular-nums">{m.unpaidStudents}</td>
                  <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0B2545] tabular-nums">
                    {formatNaira(m.totalRevenue)}
                  </td>
                  <td className="px-6 py-3.5 text-right font-mono font-semibold text-[#B91C1C] tabular-nums">
                    {formatNaira(m.outstandingFees)}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#EEF4FB] font-semibold">
                <td className="px-6 py-3.5 text-[#0B2545]">Total Combined</td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums">{combined.totalStudents}</td>
                <td className="px-4 py-3.5 text-right font-mono text-[#2563EB] tabular-nums">{combined.paidStudents}</td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums">{combined.partialStudents}</td>
                <td className="px-4 py-3.5 text-right font-mono text-[#B91C1C] tabular-nums">{combined.unpaidStudents}</td>
                <td className="px-4 py-3.5 text-right font-mono text-[#0B2545] tabular-nums">
                  {formatNaira(combined.totalRevenue)}
                </td>
                <td className="px-6 py-3.5 text-right font-mono text-[#B91C1C] tabular-nums">
                  {formatNaira(combined.outstandingFees)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Period Revenue Chart */}
      <div className="bg-white border border-[#DCE5F0] rounded-xl p-6">
        <h2 className="text-base font-bold text-[#0B2545] mb-1">Revenue by Month</h2>
        <p className="text-xs text-[#4C627C] mb-4">Payments matching {periodLabel}</p>
        <div className="h-[240px]">
          {monthlySeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6EEF7" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#4C627C' }} />
                <YAxis tickFormatter={(v) => formatNairaCompact(Number(v))} tick={{ fontSize: 11, fill: '#4C627C' }} />
                <Tooltip formatter={(value) => formatNaira(Number(value))} />
                <Bar dataKey="Revenue" fill="#0B2545" radius={[4, 4, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg text-sm text-[#4C627C]">
              No payment entries recorded for this selected period.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
