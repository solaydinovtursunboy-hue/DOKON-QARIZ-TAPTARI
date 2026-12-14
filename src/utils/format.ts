const UZ_MONTHS_SHORT = [
  'yan',
  'fev',
  'mar',
  'apr',
  'may',
  'iyn',
  'iyl',
  'avg',
  'sen',
  'okt',
  'noy',
  'dek',
];

export function formatSom(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formatted} so'm`;
}

export function formatNumberSpaces(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '';
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatAmountInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  const num = parseInt(digits, 10);
  if (Number.isNaN(num)) return '';
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function parseAmountInput(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  if (!digits) return 0;
  const num = parseInt(digits, 10);
  return Number.isNaN(num) ? 0 : num;
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function formatPhoneInput(raw: string): string {
  const trimmed = raw.trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return trimmed.startsWith('+') ? '+' : '';

  if (digits.startsWith('998') && digits.length <= 12) {
    const p1 = digits.slice(0, 3);
    const p2 = digits.slice(3, 5);
    const p3 = digits.slice(5, 8);
    const p4 = digits.slice(8, 10);
    const p5 = digits.slice(10, 12);
    return ['+' + p1, p2, p3, p4, p5].filter(Boolean).join(' ');
  }

  return raw;
}

export function normalizeSearchText(str: string): string {
  return str
    .toLowerCase()
    .replace(/[ʻʼ‘’'`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatDateTimeUz(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round(
    (todayStart.getTime() - dateStart.getTime()) / (1000 * 60 * 60 * 24)
  );

  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const timeStr = `${hh}:${mm}`;

  if (diffDays === 0) return `Bugun, ${timeStr}`;
  if (diffDays === 1) return `Kecha, ${timeStr}`;

  const day = date.getDate();
  const month = UZ_MONTHS_SHORT[date.getMonth()] ?? '';
  if (date.getFullYear() === now.getFullYear()) {
    return `${day}-${month}, ${timeStr}`;
  }
  return `${day}-${month} ${date.getFullYear()}, ${timeStr}`;
}

export function formatFullDateTimeUz(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy}, ${hh}:${min}`;
}
