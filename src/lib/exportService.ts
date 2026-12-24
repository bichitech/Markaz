import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  formatNaira,
  type Payment,
  PAYMENT_METHOD_LABELS,
  SCHOOL_IDENTITY,
  type SectionMetrics,
  SECTIONS,
  type Student,
} from '../types/school';

export function exportFinancialReportExcel(options: {
  title: string;
  periodLabel: string;
  academicYear: string;
  metrics: SectionMetrics[];
  students: Student[];
  payments: Payment[];
}): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryRows = options.metrics.map((m) => ({
    Section: SECTIONS[m.section].label,
    Schedule: SECTIONS[m.section].schedule,
    'Total Students': m.totalStudents,
    'Paid Students': m.paidStudents,
    'Partial Payments': m.partialStudents,
    'Unpaid Students': m.unpaidStudents,
    'Revenue Collected (NGN)': m.totalRevenue,
    'Expected Fees (NGN)': m.expectedRevenue,
    'Outstanding Fees (NGN)': m.outstandingFees,
    'Collection Rate (%)': m.collectionRate,
  }));

  const totalRow = {
    Section: 'TOTAL SCHOOL COMBINED',
    Schedule: 'All Sections',
    'Total Students': options.metrics.reduce((a, b) => a + b.totalStudents, 0),
    'Paid Students': options.metrics.reduce((a, b) => a + b.paidStudents, 0),
    'Partial Payments': options.metrics.reduce((a, b) => a + b.partialStudents, 0),
    'Unpaid Students': options.metrics.reduce((a, b) => a + b.unpaidStudents, 0),
    'Revenue Collected (NGN)': options.metrics.reduce((a, b) => a + b.totalRevenue, 0),
    'Expected Fees (NGN)': options.metrics.reduce((a, b) => a + b.expectedRevenue, 0),
    'Outstanding Fees (NGN)': options.metrics.reduce((a, b) => a + b.outstandingFees, 0),
    'Collection Rate (%)': 0,
  };
  totalRow['Collection Rate (%)'] =
    totalRow['Expected Fees (NGN)'] > 0
      ? Math.round((totalRow['Revenue Collected (NGN)'] / totalRow['Expected Fees (NGN)']) * 100)
      : 0;
  summaryRows.push(totalRow);

  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Financial Summary');

  // Sheet 2: Fee Payments Ledger
  const paymentRows = options.payments.map((p) => ({
    'Receipt Number': p.receiptNumber,
    'Payment Date': p.paymentDate,
    'Reg Number': p.studentRegNumber,
    'Student Name': p.studentName,
    Section: SECTIONS[p.section].shortLabel,
    Term: p.term,
    'Academic Year': p.academicYear,
    'Amount Paid (NGN)': p.amount,
    Method: PAYMENT_METHOD_LABELS[p.paymentMethod],
    'Payer Name': p.payerName,
    'Recorded By': p.recordedByName,
    Notes: p.notes,
  }));
  const wsPayments = XLSX.utils.json_to_sheet(paymentRows.length ? paymentRows : [{ Message: 'No payments in selected period' }]);
  XLSX.utils.book_append_sheet(wb, wsPayments, 'Payments Ledger');

  // Sheet 3: Students Fee Status
  const studentRows = options.students.map((s) => ({
    'Reg Number': s.regNumber,
    'Full Name': s.fullName,
    Gender: s.gender === 'male' ? 'Male' : 'Female',
    Section: SECTIONS[s.section].shortLabel,
    Class: s.classLevel,
    Guardian: s.guardianName,
    'Guardian Phone': s.guardianPhone,
    'Term Fee (NGN)': s.termFee,
    'Total Paid (NGN)': s.totalPaid,
    'Balance (NGN)': s.balance,
    Status: s.paymentStatus.toUpperCase(),
    'Last Payment Date': s.lastPaymentDate || '—',
  }));
  const wsStudents = XLSX.utils.json_to_sheet(studentRows.length ? studentRows : [{ Message: 'No students found' }]);
  XLSX.utils.book_append_sheet(wb, wsStudents, 'Student Balances');

  const safeFileName = `Markaz_Uthman_${options.title.replace(/[^a-zA-Z0-9]+/g, '_')}_${options.periodLabel.replace(/[^a-zA-Z0-9]+/g, '_')}.xlsx`;
  XLSX.writeFile(wb, safeFileName);
}

export function exportFinancialReportPDF(options: {
  title: string;
  periodLabel: string;
  academicYear: string;
  metrics: SectionMetrics[];
  payments: Payment[];
  unpaidStudents: Student[];
}): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();

  // Header band (Dark Blue)
  pdf.setFillColor(11, 37, 69);
  pdf.rect(0, 0, pageWidth, 88, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.text(SCHOOL_IDENTITY.englishName, 40, 36);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.setTextColor(220, 234, 247);
  pdf.text(SCHOOL_IDENTITY.address, 40, 54);
  pdf.text(`${options.title}  |  Period: ${options.periodLabel}  |  Session: ${options.academicYear}`, 40, 70);

  // Generated date on right
  pdf.setFontSize(9);
  pdf.text(`Generated: ${new Date().toLocaleDateString('en-GB')}`, pageWidth - 40, 36, { align: 'right' });

  // Section summary table
  pdf.setTextColor(11, 37, 69);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.text('1. Section Financial Summary', 40, 118);

  const totalStudents = options.metrics.reduce((s, m) => s + m.totalStudents, 0);
  const totalPaid = options.metrics.reduce((s, m) => s + m.paidStudents, 0);
  const totalUnpaid = options.metrics.reduce((s, m) => s + m.unpaidStudents, 0);
  const totalRev = options.metrics.reduce((s, m) => s + m.totalRevenue, 0);
  const totalOut = options.metrics.reduce((s, m) => s + m.outstandingFees, 0);

  autoTable(pdf, {
    startY: 128,
    head: [['Section', 'Students', 'Paid', 'Unpaid', 'Revenue', 'Outstanding']],
    body: [
      ...options.metrics.map((m) => [
        SECTIONS[m.section].shortLabel,
        String(m.totalStudents),
        String(m.paidStudents),
        String(m.unpaidStudents),
        `NGN ${m.totalRevenue.toLocaleString('en-NG')}`,
        `NGN ${m.outstandingFees.toLocaleString('en-NG')}`,
      ]),
      [
        'TOTAL COMBINED',
        String(totalStudents),
        String(totalPaid),
        String(totalUnpaid),
        `NGN ${totalRev.toLocaleString('en-NG')}`,
        `NGN ${totalOut.toLocaleString('en-NG')}`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [11, 37, 69], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [11, 37, 69] },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
    },
    didParseCell: (data) => {
      if (data.row.index === options.metrics.length && data.section === 'body') {
        data.cell.styles.fontStyle = 'bold';
        data.cell.styles.fillColor = [220, 234, 247];
      }
    },
  });

  const afterSummaryY = (pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 260;

  // Payments Ledger
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(12);
  pdf.text(`2. Payment Transactions (${options.payments.length})`, 40, afterSummaryY + 28);

  autoTable(pdf, {
    startY: afterSummaryY + 38,
    head: [['Receipt No.', 'Date', 'Student', 'Section', 'Method', 'Amount']],
    body: options.payments.length
      ? options.payments.map((p) => [
          p.receiptNumber,
          p.paymentDate,
          `${p.studentName}\n(${p.studentRegNumber})`,
          SECTIONS[p.section].shortLabel,
          PAYMENT_METHOD_LABELS[p.paymentMethod],
          `NGN ${p.amount.toLocaleString('en-NG')}`,
        ])
      : [['No payments recorded for the selected period.', '', '', '', '', '']],
    theme: 'striped',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: [11, 37, 69] },
    columnStyles: { 5: { halign: 'right' } },
  });

  const afterPaymentsY = (pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 450;

  if (options.unpaidStudents.length > 0) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.setTextColor(185, 28, 28);
    pdf.text(`3. Outstanding Fee Accounts (${options.unpaidStudents.length})`, 40, Math.min(afterPaymentsY + 28, 720));

    autoTable(pdf, {
      startY: Math.min(afterPaymentsY + 38, 730),
      head: [['Reg No.', 'Student Name', 'Section', 'Class', 'Balance']],
      body: options.unpaidStudents.map((s) => [
        s.regNumber,
        s.fullName,
        SECTIONS[s.section].shortLabel,
        s.classLevel,
        `NGN ${s.balance.toLocaleString('en-NG')}`,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [185, 28, 28], textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [11, 37, 69] },
      columnStyles: { 4: { halign: 'right' } },
    });
  }

  const safeFileName = `Markaz_Uthman_${options.title.replace(/[^a-zA-Z0-9]+/g, '_')}_${options.periodLabel.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`;
  pdf.save(safeFileName);
}

export function downloadReceiptPDF(payment: Payment, student?: Student): void {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a5' });
  const w = pdf.internal.pageSize.getWidth();

  // Outer border
  pdf.setDrawColor(11, 37, 69);
  pdf.setLineWidth(1.5);
  pdf.rect(18, 18, w - 36, pdf.internal.pageSize.getHeight() - 36);

  // Header band
  pdf.setFillColor(11, 37, 69);
  pdf.rect(18, 18, w - 36, 74, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(13);
  pdf.text(SCHOOL_IDENTITY.englishName, w / 2, 46, { align: 'center' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.setTextColor(220, 234, 247);
  pdf.text(SCHOOL_IDENTITY.address, w / 2, 62, { align: 'center' });
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  pdf.text('OFFICIAL SCHOOL FEE PAYMENT RECEIPT', w / 2, 80, { align: 'center' });

  // Receipt meta bar
  pdf.setFillColor(238, 244, 251);
  pdf.rect(18, 92, w - 36, 30, 'F');
  pdf.setTextColor(11, 37, 69);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9);
  pdf.text(`Receipt No: ${payment.receiptNumber}`, 32, 111);
  pdf.text(`Date: ${payment.paymentDate}`, w - 32, 111, { align: 'right' });

  // Body details
  const rows = [
    ['Student Name', payment.studentName],
    ['Registration No.', payment.studentRegNumber],
    ['Educational Section', SECTIONS[payment.section].label],
    ['Academic Term', `${payment.term} (${payment.academicYear})`],
    ['Payment Method', PAYMENT_METHOD_LABELS[payment.paymentMethod]],
    ['Payer / Guardian', payment.payerName || '—'],
    ['Recorded By', payment.recordedByName],
  ];
  if (student) {
    rows.push(['Total Term Fee', `NGN ${student.termFee.toLocaleString('en-NG')}`]);
    rows.push(['Total Paid to Date', `NGN ${student.totalPaid.toLocaleString('en-NG')}`]);
    rows.push(['Remaining Balance', `NGN ${student.balance.toLocaleString('en-NG')}`]);
  }
  if (payment.notes) {
    rows.push(['Notes', payment.notes]);
  }

  autoTable(pdf, {
    startY: 138,
    margin: { left: 32, right: 32 },
    body: rows,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 5, textColor: [11, 37, 69] },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 120, textColor: [76, 98, 124] },
      1: { cellWidth: 'auto' },
    },
    didDrawCell: (data) => {
      pdf.setDrawColor(220, 229, 240);
      pdf.setLineWidth(0.5);
      pdf.line(data.cell.x, data.cell.y + data.cell.height, data.cell.x + data.cell.width, data.cell.y + data.cell.height);
    },
  });

  const endY = (pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 370;

  // Amount highlight box
  pdf.setFillColor(11, 37, 69);
  pdf.rect(32, endY + 18, w - 64, 42, 'F');
  pdf.setTextColor(220, 234, 247);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8.5);
  pdf.text('AMOUNT RECEIVED', 44, endY + 35);
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(15);
  pdf.text(`NGN ${payment.amount.toLocaleString('en-NG')}`, w - 44, endY + 44, { align: 'right' });

  // Footer signature line
  pdf.setTextColor(76, 98, 124);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(8);
  const sigY = Math.min(endY + 106, pdf.internal.pageSize.getHeight() - 48);
  pdf.line(32, sigY, 165, sigY);
  pdf.text('Bursar Signature & Stamp', 32, sigY + 12);
  pdf.line(w - 165, sigY, w - 32, sigY);
  pdf.text(`Verified: ${formatNaira(payment.amount)}`, w - 165, sigY + 12);

  pdf.save(`Receipt_${payment.receiptNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
}
