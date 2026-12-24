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
import { Download, Eye, FileSpreadsheet, Printer, Search } from 'lucide-react';
import { exportFinancialReportExcel, exportFinancialReportPDF } from '../lib/exportService';
import {
  computeSectionMetrics,
  formatNaira,
  formatNairaCompact,
  type Payment,
  PAYMENT_METHOD_LABELS,
  PaymentStatus,
  SCHOOL_IDENTITY,
  type SchoolSettings,
  SectionId,
  SECTION_LIST,
  SECTIONS,
  type Student,
} from '../types/school';

interface SecretaryPortalViewProps {
  students: Student[];
  payments: Payment[];
  settings: SchoolSettings;
  secretaryName: string;
  onViewReceipt: (payment: Payment) => void;
  onSelectStudent: (student: Student) => void;
}

type SecretaryTab = 'overview' | 'students' | 'payments' | 'reports';

export function SecretaryPortalView({
  students,
  payments,
  settings,
  secretaryName,
  onViewReceipt,
  onSelectStudent,
}: SecretaryPortalViewProps) {
  const [tab, setTab] = useState<SecretaryTab>('overview');
  const [studentQuery, setStudentQuery] = useState('');
  const [studentSection, setStudentSection] = useState<SectionId | 'all'>('all');
  const [studentStatus, setStudentStatus] = useState<'all' | 'paid' | 'partial' | 'unpaid'>('all');
  const [paymentQuery, setPaymentQuery] = useState('');
  const [paymentSection, setPaymentSection] = useState<SectionId | 'all'>('all');

  const sectionMetrics = useMemo(
    () => SECTION_LIST.map((sec) => computeSectionMetrics(students, payments, sec.id)),
    [students, payments]
  );

  const totals = useMemo(() => {
    const totalStudents = sectionMetrics.reduce((s, m) => s + m.totalStudents, 0);
    const paidStudents = sectionMetrics.reduce((s, m) => s + m.paidStudents, 0);
    const partialStudents = sectionMetrics.reduce((s, m) => s + m.partialStudents, 0);
    const unpaidStudents = sectionMetrics.reduce((s, m) => s + m.unpaidStudents, 0);
    const totalRevenue = sectionMetrics.reduce((s, m) => s + m.totalRevenue, 0);
    const expectedRevenue = sectionMetrics.reduce((s, m) => s + m.expectedRevenue, 0);
    const outstandingFees = sectionMetrics.reduce((s, m) => s + m.outstandingFees, 0);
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
  }, [sectionMetrics]);

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (studentSection !== 'all' && s.section !== studentSection) return false;
      if (studentStatus !== 'all' && s.paymentStatus !== studentStatus) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.regNumber.toLowerCase().includes(q) ||
        s.classLevel.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        s.guardianPhone.toLowerCase().includes(q)
      );
    });
  }, [students, studentSection, studentStatus, studentQuery]);

  const filteredPayments = useMemo(() => {
    const q = paymentQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (paymentSection !== 'all' && p.section !== paymentSection) return false;
      if (!q) return true;
      return (
        p.receiptNumber.toLowerCase().includes(q) ||
        p.studentName.toLowerCase().includes(q) ||
        p.studentRegNumber.toLowerCase().includes(q) ||
        p.recordedByName.toLowerCase().includes(q) ||
        p.paymentDate.includes(q)
      );
    });
  }, [payments, paymentSection, paymentQuery]);

  const chartData = useMemo(
    () =>
      sectionMetrics.map((m) => ({
        name: SECTIONS[m.section].shortLabel,
        Revenue: m.totalRevenue,
        Outstanding: m.outstandingFees,
      })),
    [sectionMetrics]
  );

  const unpaidStudents = useMemo(
    () => students.filter((s) => s.paymentStatus !== PaymentStatus.PAID),
    [students]
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0B2545] text-white rounded-xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-arabic text-2xl sm:text-3xl font-bold leading-tight text-white">
            {settings.schoolNameAr || SCHOOL_IDENTITY.arabicName}
          </p>
          <h1 className="text-lg sm:text-xl font-bold text-[#DCEAF7] mt-1">
            Secretary Portal — Full Records &amp; Payment Oversight
          </h1>
          <p className="text-xs text-[#BFD7F0] mt-1">
            Signed in as {secretaryName} · Read-only access · {settings.currentTerm} · {settings.academicYear}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              exportFinancialReportExcel({
                title: 'Secretary_Overview_Report',
                periodLabel: `${settings.currentTerm}_${settings.academicYear}`,
                academicYear: settings.academicYear,
                metrics: sectionMetrics,
                students,
                payments,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B2545] bg-[#DCEAF7] rounded-lg hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={() =>
              exportFinancialReportPDF({
                title: 'Secretary_Overview_Report',
                periodLabel: `${settings.currentTerm}_${settings.academicYear}`,
                academicYear: settings.academicYear,
                metrics: sectionMetrics,
                payments,
                unpaidStudents,
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#3B82F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            PDF
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4C627C]">Total Students</p>
          <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[#0B2545] tabular-nums">
            {totals.totalStudents}
          </p>
          <p className="mt-1 text-xs text-[#4C627C]">All 3 sections</p>
        </div>

        <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4C627C]">Total Revenue</p>
          <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[#0B2545] tabular-nums">
            {formatNairaCompact(totals.totalRevenue)}
          </p>
          <p className="mt-1 font-mono text-xs text-[#2563EB] tabular-nums truncate">
            {formatNaira(totals.totalRevenue)}
          </p>
        </div>

        <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4C627C]">Paid in Full</p>
          <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[#2563EB] tabular-nums">
            {totals.paidStudents}
          </p>
          <p className="mt-1 text-xs text-[#4C627C]">{totals.collectionRate}% collected</p>
        </div>

        <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#4C627C]">Unpaid &amp; Due</p>
          <p className="mt-1.5 font-mono text-2xl sm:text-3xl font-semibold text-[#B91C1C] tabular-nums">
            {totals.unpaidStudents + totals.partialStudents}
          </p>
          <p className="mt-1 font-mono text-xs text-[#B91C1C] tabular-nums truncate">
            {formatNaira(totals.outstandingFees)}
          </p>
        </div>
      </div>

      {/* Segmented Section Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#EEF4FB] border border-[#DCEAF7] rounded-lg overflow-x-auto">
        {(
          [
            ['overview', 'All Sections'],
            ['students', `All Students (${students.length})`],
            ['payments', `All Payments (${payments.length})`],
            ['reports', 'Summary Report'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id
                ? 'bg-white text-[#0B2545] border border-[#DCE5F0]'
                : 'text-[#4C627C] hover:text-[#0B2545]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-[#DCE5F0] rounded-xl p-5 sm:p-6">
            <h2 className="text-base font-bold text-[#0B2545]">Revenue vs Outstanding by Section</h2>
            <p className="text-xs text-[#4C627C] mt-0.5 mb-4">Live combined financial overview</p>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E6EEF7" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4C627C' }} />
                  <YAxis tickFormatter={(v) => formatNairaCompact(Number(v))} tick={{ fontSize: 11, fill: '#4C627C' }} />
                  <Tooltip formatter={(value) => formatNaira(Number(value))} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Revenue" fill="#0B2545" radius={[4, 4, 0, 0]} maxBarSize={48} />
                  <Bar dataKey="Outstanding" fill="#B91C1C" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#DCE5F0] rounded-xl p-5 sm:p-6 divide-y divide-[#DCE5F0]">
            <h2 className="text-base font-bold text-[#0B2545] pb-3">Section Breakdown</h2>
            {sectionMetrics.map((m) => (
              <div key={m.section} className="py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0B2545]">{SECTIONS[m.section].label}</p>
                  <p className="text-xs text-[#4C627C] mt-1 tabular-nums">
                    {m.totalStudents} students · {m.paidStudents} paid ·{' '}
                    <span className="text-[#B91C1C] font-medium">
                      {m.unpaidStudents + m.partialStudents} owing
                    </span>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums">
                    {formatNaira(m.totalRevenue)}
                  </p>
                  <p className="font-mono text-xs text-[#B91C1C] tabular-nums">
                    {formatNaira(m.outstandingFees)} due
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#4C627C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Search student name, ID, or guardian..."
                className="w-full min-h-[42px] pl-9 pr-3 text-sm bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
              />
            </div>
            <select
              aria-label="Filter section"
              value={studentSection}
              onChange={(e) => setStudentSection(e.target.value as SectionId | 'all')}
              className="min-h-[42px] px-3 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
            >
              <option value="all">All Sections</option>
              {SECTION_LIST.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.shortLabel}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status"
              value={studentStatus}
              onChange={(e) => setStudentStatus(e.target.value as 'all' | 'paid' | 'partial' | 'unpaid')}
              className="min-h-[42px] px-3 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>

          {/* Mobile cards + Desktop table */}
          <div className="md:hidden space-y-3">
            {filteredStudents.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelectStudent(s)}
                className="w-full text-left bg-white border border-[#DCE5F0] rounded-xl p-4 space-y-2 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#0B2545]">{s.fullName}</p>
                    <p className="font-mono text-xs text-[#2563EB] tabular-nums">{s.regNumber}</p>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      s.paymentStatus === PaymentStatus.PAID
                        ? 'text-[#0B2545]'
                        : s.paymentStatus === PaymentStatus.PARTIAL
                        ? 'text-[#2563EB]'
                        : 'text-[#B91C1C]'
                    }`}
                  >
                    {s.paymentStatus === PaymentStatus.PAID ? 'Paid' : s.paymentStatus === PaymentStatus.PARTIAL ? 'Partial' : 'Unpaid'}
                  </span>
                </div>
                <p className="text-xs text-[#4C627C]">
                  {SECTIONS[s.section].shortLabel} · {s.classLevel}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-[#DCE5F0] text-xs font-mono tabular-nums">
                  <span className="text-[#4C627C]">Paid: {formatNaira(s.totalPaid)}</span>
                  <span className={s.balance > 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#0B2545]'}>
                    Bal: {formatNaira(s.balance)}
                  </span>
                </div>
              </button>
            ))}
          </div>

          <div className="hidden md:block bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
                  <tr>
                    <th className="text-left px-5 py-3">Reg ID</th>
                    <th className="text-left px-4 py-3">Student</th>
                    <th className="text-left px-4 py-3">Section</th>
                    <th className="text-right px-4 py-3">Paid</th>
                    <th className="text-right px-4 py-3">Balance</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-5 py-3">History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5F0]">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F4F7FB]">
                      <td className="px-5 py-3 font-mono text-xs text-[#2563EB] tabular-nums whitespace-nowrap">{s.regNumber}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B2545]">{s.fullName}</p>
                        <p className="text-xs text-[#4C627C]">{s.classLevel}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">{SECTIONS[s.section].shortLabel}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">{formatNaira(s.totalPaid)}</td>
                      <td className={`px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums ${s.balance > 0 ? 'text-[#B91C1C]' : 'text-[#4C627C]'}`}>
                        {formatNaira(s.balance)}
                      </td>
                      <td className={`px-4 py-3 text-xs font-semibold ${s.paymentStatus === PaymentStatus.PAID ? 'text-[#0B2545]' : s.paymentStatus === PaymentStatus.PARTIAL ? 'text-[#2563EB]' : 'text-[#B91C1C]'}`}>
                        {s.paymentStatus === PaymentStatus.PAID ? 'Paid' : s.paymentStatus === PaymentStatus.PARTIAL ? 'Partial' : 'Unpaid'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectStudent(s)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#0B2545] cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-4">
          <div className="bg-white border border-[#DCE5F0] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#4C627C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={paymentQuery}
                onChange={(e) => setPaymentQuery(e.target.value)}
                placeholder="Search receipt number, student, bursar, or date..."
                className="w-full min-h-[42px] pl-9 pr-3 text-sm bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
              />
            </div>
            <select
              aria-label="Filter payment section"
              value={paymentSection}
              onChange={(e) => setPaymentSection(e.target.value as SectionId | 'all')}
              className="min-h-[42px] px-3 text-xs font-semibold text-[#0B2545] bg-[#F4F7FB] border border-[#DCE5F0] rounded-lg"
            >
              <option value="all">All Sections</option>
              {SECTION_LIST.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="md:hidden space-y-3">
            {filteredPayments.map((p) => (
              <div key={p.id} className="bg-white border border-[#DCE5F0] rounded-xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#0B2545] tabular-nums">{p.receiptNumber}</p>
                    <p className="text-sm font-semibold text-[#0B2545] mt-0.5">{p.studentName}</p>
                  </div>
                  <p className="font-mono text-sm font-semibold text-[#0B2545] tabular-nums">
                    {formatNaira(p.amount)}
                  </p>
                </div>
                <p className="text-xs text-[#4C627C]">
                  {SECTIONS[p.section].shortLabel} · {p.paymentDate} · {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                </p>
                <div className="flex items-center justify-between pt-2 border-t border-[#DCE5F0]">
                  <span className="text-xs text-[#4C627C]">By: {p.recordedByName}</span>
                  <button
                    type="button"
                    onClick={() => onViewReceipt(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#2563EB] bg-[#EEF4FB] rounded-md cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Receipt
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
                  <tr>
                    <th className="text-left px-5 py-3">Receipt No.</th>
                    <th className="text-left px-4 py-3">Date</th>
                    <th className="text-left px-4 py-3">Student</th>
                    <th className="text-left px-4 py-3">Section</th>
                    <th className="text-left px-4 py-3">Recorded By</th>
                    <th className="text-right px-4 py-3">Amount</th>
                    <th className="text-right px-5 py-3">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5F0]">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F4F7FB]">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0B2545] tabular-nums whitespace-nowrap">
                        {p.receiptNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#4C627C] tabular-nums whitespace-nowrap">
                        {p.paymentDate}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0B2545]">{p.studentName}</p>
                        <p className="font-mono text-xs text-[#4C627C]">{p.studentRegNumber}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">{SECTIONS[p.section].shortLabel}</td>
                      <td className="px-4 py-3 text-xs text-[#4C627C] whitespace-nowrap">{p.recordedByName}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#0B2545] tabular-nums whitespace-nowrap">
                        {formatNaira(p.amount)}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(p)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#0B2545] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="bg-white border border-[#DCE5F0] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE5F0]">
            <h2 className="text-base font-bold text-[#0B2545]">School-Wide Financial Summary</h2>
            <p className="text-xs text-[#4C627C] mt-0.5">
              Use the Excel or PDF buttons above to download full reports.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#EEF4FB] text-[#4C627C] text-xs font-semibold">
                <tr>
                  <th className="text-left px-6 py-3">Section</th>
                  <th className="text-right px-4 py-3">Students</th>
                  <th className="text-right px-4 py-3">Paid</th>
                  <th className="text-right px-4 py-3">Unpaid</th>
                  <th className="text-right px-4 py-3">Revenue</th>
                  <th className="text-right px-6 py-3">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5F0]">
                {sectionMetrics.map((m) => (
                  <tr key={m.section}>
                    <td className="px-6 py-3.5 font-medium text-[#0B2545] whitespace-nowrap">{SECTIONS[m.section].label}</td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">{m.totalStudents}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-[#2563EB] tabular-nums">{m.paidStudents}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-[#B91C1C] tabular-nums">{m.unpaidStudents + m.partialStudents}</td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-[#0B2545] tabular-nums">{formatNaira(m.totalRevenue)}</td>
                    <td className="px-6 py-3.5 text-right font-mono font-semibold text-[#B91C1C] tabular-nums">{formatNaira(m.outstandingFees)}</td>
                  </tr>
                ))}
                <tr className="bg-[#EEF4FB] font-semibold">
                  <td className="px-6 py-3.5 text-[#0B2545]">TOTAL COMBINED</td>
                  <td className="px-4 py-3.5 text-right font-mono tabular-nums">{totals.totalStudents}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#2563EB] tabular-nums">{totals.paidStudents}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#B91C1C] tabular-nums">{totals.unpaidStudents + totals.partialStudents}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-[#0B2545] tabular-nums">{formatNaira(totals.totalRevenue)}</td>
                  <td className="px-6 py-3.5 text-right font-mono text-[#B91C1C] tabular-nums">{formatNaira(totals.outstandingFees)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
