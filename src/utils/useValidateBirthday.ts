const MAX_AGE_YEARS = 120;

// "YYYY-MM-DD" in the user's local timezone (toISOString would use UTC)
const toDateString = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const getBirthdayBounds = () => {
  const today = new Date();
  const oldest = new Date(today);
  oldest.setFullYear(today.getFullYear() - MAX_AGE_YEARS);
  return { min: toDateString(oldest), max: toDateString(today) };
};

// Validates the "YYYY-MM-DD" string from <input type="date">. Same-format
// strings compare correctly as text, which avoids Date timezone shifts.
export const useValidateBirthday = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return "Please enter a valid date.";
  }
  const { min, max } = getBirthdayBounds();
  if (value > max) {
    return "Date of birth can't be in the future.";
  }
  if (value < min) {
    return `Please enter a date within the last ${MAX_AGE_YEARS} years.`;
  }
  return true;
};
