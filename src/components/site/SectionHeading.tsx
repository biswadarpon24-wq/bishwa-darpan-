import Link from "next/link";

export default function SectionHeading({
  children,
  href,
  id,
}: {
  children: React.ReactNode;
  href?: string;
  id?: string;
}) {
  return (
    <h2
      id={id}
      className="mb-4 border-t-[3px] border-brand pt-2 text-2xl font-bold"
    >
      {href ? (
        <Link href={href} className="hover:text-brand">
          {children}
        </Link>
      ) : (
        children
      )}
    </h2>
  );
}
