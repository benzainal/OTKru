import { ShiftCalculation, ShiftRecord } from '../types';

const MALAY_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mac',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Ogos',
  'Sep',
  'Okt',
  'Nov',
  'Dis',
];

const MALAY_MONTHS_LONG = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
];

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function isOvernightShift(startMs: number, endMs: number): boolean {
  const start = new Date(startMs);
  const end = new Date(endMs);
  const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  return endDay > startDay;
}

export function calculateShiftPay(
  startMs: number,
  endMs: number,
  basePay: number,
  normalHoursLimit: number,
  otRate: number
): ShiftCalculation {
  const safeBase = Math.max(0, Number.isFinite(basePay) ? basePay : 0);
  const safeLimit = Math.max(1, Math.min(24, Number.isFinite(normalHoursLimit) ? normalHoursLimit : 8));
  const safeOtRate = Math.max(0, Number.isFinite(otRate) ? otRate : 0);

  const diffMs = Math.max(0, endMs - startMs);
  const rawHours = diffMs / 3600000;
  const totalHours = round2(rawHours);
  const otHours = totalHours > safeLimit ? round2(totalHours - safeLimit) : 0;
  const normalHoursWorked = round2(Math.min(totalHours, safeLimit));
  const otPay = round2(otHours * safeOtRate);
  const totalPay = round2(safeBase + otPay);

  return {
    totalHours,
    normalHoursWorked,
    otHours,
    basePay: round2(safeBase),
    otPay,
    totalPay,
    isOvernight: endMs > startMs ? isOvernightShift(startMs, endMs) : false,
    isInOvertime: totalHours > safeLimit,
  };
}

export function formatRM(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `RM ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatRMCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Number.isInteger(safe)) {
    return `RM ${safe.toLocaleString('en-US')}`;
  }
  return formatRM(safe);
}

export function formatHours(hours: number): string {
  const rounded = round2(hours);
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return rounded.toFixed(2).replace(/0$/, '');
}

export function formatMalayMonthYear(date: Date): string {
  return `${MALAY_MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatMalayTime(ms: number): string {
  const d = new Date(ms);
  const h24 = d.getHours();
  const min = String(d.getMinutes()).padStart(2, '0');
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

  let period = 'PGI';
  if (h24 >= 12 && h24 < 19) {
    period = 'PTG';
  } else if (h24 >= 19) {
    period = 'MLM';
  }

  return `${h12}:${min} ${period}`;
}

export function formatMalayDayMonth(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MALAY_MONTHS_SHORT[d.getMonth()]}`;
}

export function formatMalayShortDateTime(ms: number): string {
  return `${formatMalayDayMonth(ms)}, ${formatMalayTime(ms)}`;
}

export function formatMalayFullDateTime(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} ${MALAY_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${formatMalayTime(ms)}`;
}

export function formatMalaySlipRange(startMs: number, endMs: number): string {
  return `${formatMalayDayMonth(startMs)} (${formatMalayTime(startMs)}) – ${formatMalayDayMonth(endMs)} (${formatMalayTime(endMs)})`;
}

export function formatDurationHMS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = String(Math.floor(clamped / 3600)).padStart(2, '0');
  const m = String(Math.floor((clamped % 3600) / 60)).padStart(2, '0');
  const s = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function toDateTimeLocalValue(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
}

export function fromDateTimeLocalValue(value: string): number | null {
  if (!value) return null;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

export function buildWhatsAppSlipText(shift: ShiftRecord, crewName?: string): string {
  const lines: string[] = [
    '*SLIP TUNTUTAN KERJA - OTKru*',
    '--------------------------------',
  ];
  if (crewName && crewName.trim()) {
    lines.push(`Nama Kru: ${crewName.trim()}`);
  }
  lines.push(`Event: ${shift.eventName}`);
  lines.push(`Tempoh: ${formatMalaySlipRange(shift.startTimeMs, shift.endTimeMs)}`);
  lines.push(`Jumlah Jam: ${formatHours(shift.totalHours)} jam`);
  lines.push('');
  lines.push(`• Bayaran Asas (${formatHours(shift.normalHoursLimit)} jam): ${formatRM(shift.basePay)}`);
  lines.push(
    `• Kerja Lebih Masa / OT (${formatHours(shift.otHours)} jam × ${formatRMCompact(shift.otRate)}): ${formatRM(shift.otPay)}`
  );
  lines.push('--------------------------------');
  lines.push(`*JUMLAH TUNTUTAN: ${formatRM(shift.totalPay)}*`);
  return lines.join('\n');
}

export function generateShiftId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `shift_${Date.now()}_${rand}`;
}
