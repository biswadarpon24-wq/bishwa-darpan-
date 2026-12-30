export function toBnNumber(value: number): string {
  return new Intl.NumberFormat("bn-BD").format(value);
}

// কমা ছাড়া বাংলা অঙ্ক (যেমন সাল: ২০২৬)
export function toBnDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
}

export function formatBnDate(value: string | Date): string {
  return new Intl.DateTimeFormat("bn-BD", {
    dateStyle: "long",
    timeZone: "Asia/Dhaka",
  }).format(new Date(value));
}

export function formatBnDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat("bn-BD", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(new Date(value));
}

// ডাটাবেসের সময়কে datetime-local ঘরের জন্য ঢাকার সময়ে (YYYY-MM-DDTHH:mm) রূপান্তর
export function toDhakaInput(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Dhaka",
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(date)
    .replace(" ", "T");
}
