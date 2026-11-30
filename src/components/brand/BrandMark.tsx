import { Plane } from "lucide-react";
import { cn } from "@/lib/utils";

type BrandMarkProps = {
  size?: "default" | "lg";
  className?: string;
};

export function BrandMark({ size = "default", className }: BrandMarkProps) {
  const isLarge = size === "lg";

  return (
    <div className={cn("inline-flex items-center", isLarge ? "gap-4" : "gap-3", className)}>
      <span
        className={cn(
          "grid shrink-0 place-items-center bg-[var(--gradient-brand)] text-primary-foreground shadow-[var(--shadow-brand)]",
          isLarge ? "h-14 w-14 rounded-2xl" : "h-10 w-10 rounded-xl",
        )}
      >
        <Plane className={cn(isLarge ? "h-7 w-7" : "h-5 w-5")} />
      </span>

      <div className="flex flex-col leading-none text-left">
        <span
          className={cn(
            "font-display font-extrabold tracking-tight text-foreground",
            isLarge ? "text-2xl sm:text-3xl" : "text-[15px]",
          )}
        >
          Qualidade <span className="latam-brand-text">LATAM</span>
        </span>
        <span
          className={cn(
            "font-extrabold uppercase text-primary-soft",
            isLarge
              ? "mt-1.5 text-xs tracking-[0.26em]"
              : "mt-1 text-[9px] tracking-[0.22em]",
          )}
        >
          by Konecta
        </span>
      </div>
    </div>
  );
}