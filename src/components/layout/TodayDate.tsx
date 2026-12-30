"use client";

import { useEffect, useState } from "react";

// আজকের তারিখ বাংলায়, পাঠকের ব্রাউজারে তৈরি হয় (সার্ভারের খরচ নেই)।
export default function TodayDate() {
  const [text, setText] = useState("");

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("bn-BD", {
      dateStyle: "full",
      timeZone: "Asia/Dhaka",
    });
    setText(formatter.format(new Date()));
  }, []);

  return <time suppressHydrationWarning>{text || "\u00A0"}</time>;
}
