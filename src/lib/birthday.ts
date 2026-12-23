export const MIN_AGE = 13;

/** Reads a day / month / four-digit year into an ISO date and an age.
 *  An impossible date (31 Feb) or an age outside 0–120 gives iso "". */
export function readBirthday(d: string, m: string, y: string): { iso: string; age: number } {
  const day = Number(d), month = Number(m), year = Number(y);
  if (!day || !month || y.length !== 4 || !year) return { iso: "", age: -1 };
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return { iso: "", age: -1 };
  }
  const now = new Date();
  let age = now.getFullYear() - year;
  if (now.getMonth() + 1 < month || (now.getMonth() + 1 === month && now.getDate() < day)) age -= 1;
  if (age < 0 || age > 120) return { iso: "", age: -1 };
  const pad = (n: number) => String(n).padStart(2, "0");
  return { iso: `${year}-${pad(month)}-${pad(day)}`, age };
}
