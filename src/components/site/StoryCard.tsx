import Link from "next/link";
import { mediaUrl } from "@/lib/media";
import { formatBnDate } from "@/lib/bangla";
import type { ArticleCard } from "@/lib/data/articles";

type Variant = "lead" | "card" | "row" | "text";

function Thumb({
  article,
  className,
  priority = false,
}: {
  article: ArticleCard;
  className: string;
  priority?: boolean;
}) {
  const src = mediaUrl(article.feature_image_path);
  if (!src) {
    return <div className={`${className} bg-panel`} aria-hidden="true" />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className={`${className} object-cover`}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}

function Meta({ article, categoryName }: { article: ArticleCard; categoryName?: string | null }) {
  return (
    <p className="text-sm text-muted">
      {article.is_sponsored ? "স্পনসরড · " : ""}
      {categoryName ? `${categoryName} · ` : ""}
      {article.published_at ? formatBnDate(article.published_at) : ""}
    </p>
  );
}

export default function StoryCard({
  article,
  href,
  categoryName,
  variant = "card",
  priority = false,
}: {
  article: ArticleCard;
  href: string;
  categoryName?: string | null;
  variant?: Variant;
  priority?: boolean;
}) {
  if (variant === "lead") {
    return (
      <article>
        <Link href={href} tabIndex={-1} aria-hidden="true">
          <Thumb article={article} className="aspect-video w-full" priority={priority} />
        </Link>
        <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
          <Link href={href} className="hover:text-brand">
            {article.title}
          </Link>
        </h2>
        {article.summary && <p className="mt-2 text-lg text-muted">{article.summary}</p>}
        <div className="mt-2">
          <Meta article={article} categoryName={categoryName} />
        </div>
      </article>
    );
  }

  if (variant === "row") {
    return (
      <article className="flex gap-3 border-b border-rule py-3">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="shrink-0">
          <Thumb article={article} className="h-[76px] w-28" />
        </Link>
        <div className="min-w-0">
          <h3 className="text-lg font-bold">
            <Link href={href} className="hover:text-brand">
              {article.title}
            </Link>
          </h3>
          <Meta article={article} categoryName={categoryName} />
        </div>
      </article>
    );
  }

  if (variant === "text") {
    return (
      <article className="border-b border-rule py-2">
        <h3 className="text-lg font-bold">
          <Link href={href} className="hover:text-brand">
            {article.title}
          </Link>
        </h3>
        <Meta article={article} categoryName={categoryName} />
      </article>
    );
  }

  return (
    <article>
      <Link href={href} tabIndex={-1} aria-hidden="true">
        <Thumb article={article} className="aspect-video w-full" />
      </Link>
      <h3 className="mt-2 text-xl font-bold">
        <Link href={href} className="hover:text-brand">
          {article.title}
        </Link>
      </h3>
      <Meta article={article} categoryName={categoryName} />
    </article>
  );
}
