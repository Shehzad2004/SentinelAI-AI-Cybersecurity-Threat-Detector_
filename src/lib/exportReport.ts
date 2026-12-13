import Papa from 'papaparse';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AnalyzedFlow } from '@/src/types/sentinel';
import { computeDashboardStats, formatBytes, formatDuration } from '@/src/lib/utils';

export function exportAlertsToCsv(rows: AnalyzedFlow[], fileName = 'sentinelai_alerts.csv') {
  const flatRows = rows.map((item) => ({
    row: item.row,
    is_attack: item.is_attack,
    attack_type: item.attack_type,
    severity: item.severity,
    attack_probability: item.attack_probability,
    ...item.flow,
  }));

  const csv = Papa.unparse(flatRows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportToPdf(
  rows: AnalyzedFlow[],
  sourceFileName: string,
  isDemo: boolean
) {
  const stats = computeDashboardStats(rows);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(7, 11, 20);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(34, 211, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('SentinelAI Security Operations Report', 40, 38);

  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const modeLabel = isDemo ? 'Demo Simulation Mode' : 'Live UNSW-NB15 ML Engine';
  doc.text(
    `Source: ${sourceFileName}  |  Engine: ${modeLabel}  |  Generated: ${new Date().toLocaleString()}`,
    40,
    60
  );

  // Executive Summary metrics
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Executive Summary', 40, 118);

  autoTable(doc, {
    startY: 128,
    head: [['Metric', 'Value', 'Context']],
    body: [
      ['Total Flows Scanned', stats.totalFlows.toLocaleString(), 'Sanitized 42-feature UNSW-NB15 records'],
      ['Threats Detected', stats.threatsDetected.toLocaleString(), 'Flows flagged by intrusion classifier'],
      ['Threat Rate', `${stats.threatRate.toFixed(1)}%`, 'Percentage of malicious flows'],
      ['Critical Alerts', stats.criticalAlerts.toLocaleString(), 'Immediate containment recommended'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 22, 38], textColor: [255, 255, 255] },
    styles: { fontSize: 9.5, cellPadding: 6 },
    margin: { left: 40, right: 40 },
  });

  // Breakdown by Attack Type & Severity
  const afterSummaryY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 240;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Attack Category & Severity Distribution', 40, afterSummaryY + 26);

  autoTable(doc, {
    startY: afterSummaryY + 36,
    head: [['Attack Category', 'Count', 'Share of Threats']],
    body:
      stats.attacksByType.length > 0
        ? stats.attacksByType.map((item) => [
            item.name,
            item.count.toLocaleString(),
            stats.threatsDetected > 0
              ? `${((item.count / stats.threatsDetected) * 100).toFixed(1)}%`
              : '0.0%',
          ])
        : [['No attacks detected', '0', '0.0%']],
    theme: 'striped',
    headStyles: { fillColor: [30, 42, 68], textColor: [255, 255, 255] },
    styles: { fontSize: 9, cellPadding: 5 },
    margin: { left: 40, right: 40 },
  });

  // Top Threat Alerts
  const afterBreakdownY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 400;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Top Detected Alerts (Up to 25)', 40, afterBreakdownY + 26);

  const topThreats = rows
    .filter((r) => r.is_attack)
    .sort((a, b) => b.attack_probability - a.attack_probability)
    .slice(0, 25);

  autoTable(doc, {
    startY: afterBreakdownY + 36,
    head: [['Row #', 'Proto', 'Service', 'Attack Type', 'Severity', 'Confidence', 'Bytes (Src/Dst)', 'Duration']],
    body:
      topThreats.length > 0
        ? topThreats.map((item) => [
            `#${item.row}`,
            item.flow.proto.toUpperCase(),
            item.flow.service === '-' ? '—' : item.flow.service,
            item.attack_type,
            item.severity,
            `${(item.attack_probability * 100).toFixed(1)}%`,
            `${formatBytes(item.flow.sbytes)} / ${formatBytes(item.flow.dbytes)}`,
            formatDuration(item.flow.dur),
          ])
        : [['—', '—', '—', 'None', 'None', '0%', '—', '—']],
    theme: 'grid',
    headStyles: { fillColor: [15, 22, 38], textColor: [255, 255, 255] },
    styles: { fontSize: 8.5, cellPadding: 4.5 },
    margin: { left: 40, right: 40 },
  });

  doc.save(`sentinelai-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
