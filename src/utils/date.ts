const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const SHORT_MONTH_NAMES_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/**
 * Extract "YYYY-MM" from an ISO timestamp or Date instance, respecting optional billing cycleStartDay (1, 25, 28).
 * Example for cycleStartDay = 25: 2026-11-25 belongs to "2026-12".
 */
export function toYearMonth(
  input: string | Date,
  cycleStartDay: 1 | 25 | 28 = 1
): string {
  const dateKey = toDateKey(input);
  const [yStr, mStr, dStr] = dateKey.split("-");
  let year = Number.parseInt(yStr ?? "2026", 10);
  let month = Number.parseInt(mStr ?? "1", 10);
  const day = Number.parseInt(dStr ?? "1", 10);

  if (cycleStartDay > 1 && day >= cycleStartDay) {
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Extract "YYYY-MM-DD" from an ISO timestamp or Date instance.
 */
export function toDateKey(input: string | Date): string {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}/.test(input)) {
    return input.slice(0, 10);
  }
  const date = typeof input === "string" ? new Date(input) : input;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Convert "2026-12" into "Desember 2026".
 */
export function formatMonthYearLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split("-");
  const monthIndex = Number.parseInt(monthStr ?? "1", 10) - 1;
  const monthName = MONTH_NAMES_ID[monthIndex] ?? "Januari";
  return `${monthName} ${yearStr}`;
}

/**
 * Format a date key ("YYYY-MM-DD") into "Hari Ini (15 Des 2026)", "Kemarin (14 Des 2026)", or "12 Des 2026".
 */
export function formatDateGroupLabel(
  dateInput: string,
  referenceNow: Date = new Date()
): string {
  const key = toDateKey(dateInput);
  const [yStr, mStr, dStr] = key.split("-");
  const day = Number.parseInt(dStr ?? "1", 10);
  const monthName = SHORT_MONTH_NAMES_ID[Number.parseInt(mStr ?? "1", 10) - 1] ?? "Jan";
  const readable = `${day} ${monthName} ${yStr}`;

  const todayKey = toDateKey(referenceNow);
  if (key === todayKey) return `Hari Ini (${readable})`;

  const yesterday = new Date(referenceNow);
  yesterday.setDate(yesterday.getDate() - 1);
  if (key === toDateKey(yesterday)) return `Kemarin (${readable})`;

  return readable;
}
