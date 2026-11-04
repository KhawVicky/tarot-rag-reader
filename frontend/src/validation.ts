export function validateQuestion(value: string): string {
  const length = Array.from(value.trim()).length;
  if (length === 0) return "先写下你想问的问题吧。";
  if (length < 2) return "再多写一点，问题至少需要两个字。";
  if (length > 500) return "问题请控制在 500 个字以内。";
  return "";
}
