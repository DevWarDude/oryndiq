type BrandLogoProps = {
  compact?: boolean;
  className?: string;
};

export function BrandLogo({ compact = false, className = "" }: BrandLogoProps) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-2.5 ${className}`}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
        <svg
          width="28"
          height="28"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M22.4 9.6A9 9 0 1 0 25 16"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />

          <path
            d="M12 19L16 15L19 18L26 11"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      <span
        className={
          compact
            ? "sr-only"
            : "text-[23px] leading-none font-extrabold tracking-[-0.055em] text-ink"
        }
      >
        oryndiq
      </span>
    </span>
  );
}
