// অ্যাডমিন প্যানেলের সাধারণ স্টাইল। ফোনে আঙুলে চাপার জন্য বাটন ও ঘর বড় রাখা হয়েছে।
export const ui = {
  card: "rounded-lg border border-rule bg-paper p-4 sm:p-5",
  input:
    "w-full rounded-md border border-rule bg-paper px-3 py-2.5 text-base focus:border-brand",
  label: "mb-1 block text-sm font-medium",
  btn: "inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-4 py-2 text-base font-bold text-on-brand hover:bg-brand-dark disabled:opacity-60",
  btnGhost:
    "inline-flex min-h-11 items-center justify-center rounded-md border border-rule bg-paper px-4 py-2 text-base font-medium hover:bg-panel disabled:opacity-60",
  btnDanger:
    "inline-flex min-h-11 items-center justify-center rounded-md border border-brand px-4 py-2 text-base font-medium text-brand hover:bg-brand hover:text-on-brand disabled:opacity-60",
  h1: "text-2xl font-bold sm:text-3xl",
  h2: "text-lg font-bold sm:text-xl",
  muted: "text-sm text-muted",
} as const;
