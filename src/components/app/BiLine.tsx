import { splitBi } from "@/lib/bi";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Displays a bilingual value in the active language with the other language
 * as a subtle secondary subtitle when both are populated.
 */
export function BiLine({
  value,
  inline = false,
  className,
  subClassName,
  fallback = "—",
}: {
  value: unknown;
  inline?: boolean;
  className?: string;
  subClassName?: string;
  fallback?: string;
}) {
  const { lang } = useI18n();
  const { main, sub, mainLang, subLang } = splitBi(value, lang);
  if (!main) return <span className={className}>{fallback}</span>;

  return (
    <span
      className={cn(
        inline ? "inline-flex flex-wrap items-baseline gap-1.5" : "block min-w-0",
        className,
      )}
    >
      <span
        dir={mainLang === "ar" ? "rtl" : "ltr"}
        className={inline ? undefined : "block truncate"}
      >
        {main}
      </span>
      {sub && (
        <span
          dir={subLang === "ar" ? "rtl" : "ltr"}
          className={cn(
            inline
              ? "text-[11px] font-normal text-muted-foreground"
              : "block truncate text-[11px] font-normal text-muted-foreground",
            subClassName,
          )}
        >
          {sub}
        </span>
      )}
    </span>
  );
}
