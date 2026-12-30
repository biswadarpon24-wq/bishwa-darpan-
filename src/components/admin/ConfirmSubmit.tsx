"use client";

// "নিশ্চিত?" জিজ্ঞেস করে তবেই ফর্ম জমা হয় (মোছার মতো কাজে)
export default function ConfirmSubmit({
  children,
  className,
  message,
}: {
  children: React.ReactNode;
  className?: string;
  message: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
