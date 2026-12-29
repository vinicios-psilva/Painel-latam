import { cn } from "@/lib/utils";

export type UserAvatarProps = {
  name?: string | null | undefined;
  email?: string | null | undefined;
  avatarUrl?: string | null | undefined;
  size?: "sm" | "md" | "lg" | undefined;
  className?: string | undefined;
};

const SIZE_CLASSES: Record<"sm" | "md" | "lg", string> = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
  lg: "h-16 w-16 text-lg rounded-2xl",
};

export function getUserIdentity(
  name?: string | null | undefined,
  email?: string | null | undefined,
): { displayName: string; initials: string } {
  const emailPrefix = email ? email.split("@")[0] : "";
  const displayName = String(name?.trim() || emailPrefix || "Usuário");
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part[0]?.toUpperCase() ?? "")
    .join("");

  return {
    displayName,
    initials: initials || "KL",
  };
}

export function UserAvatar({
  name,
  email,
  avatarUrl,
  size = "md",
  className,
}: UserAvatarProps) {
  const { displayName, initials } = getUserIdentity(name, email);
  const cleanAvatar = typeof avatarUrl === "string" ? avatarUrl.trim() : "";

  if (cleanAvatar) {
    return (
      <img
        src={cleanAvatar}
        alt={displayName}
        className={cn(
          "shrink-0 rounded-full border border-border object-cover",
          size === "lg" && "rounded-2xl border-brand-indigo/40 shadow-md",
          SIZE_CLASSES[size],
          className,
        )}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={displayName}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border border-border/60 bg-accent font-extrabold text-foreground",
        size === "lg" && "rounded-2xl border-brand-indigo/40 text-primary-soft shadow-md",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {initials}
    </div>
  );
}