/** The day on the child's own clock, as YYYY-MM-DD. UTC would change days in the middle of the night. */
export function dayOf(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
