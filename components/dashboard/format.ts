export const numbers = new Intl.NumberFormat('en-US');
const dates = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
export const formatDate = (date: string) => dates.format(new Date(date));
export const rate = (value: number | null) =>
  value === null ? 'Unavailable' : value.toFixed(2) + '%';
