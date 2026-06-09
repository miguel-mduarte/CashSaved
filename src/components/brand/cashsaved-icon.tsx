import { cn } from "@/lib/utils";

type CashSavedIconProps = {
  className?: string;
};

export function CashSavedIcon({ className }: CashSavedIconProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-5 bg-current", className)}
      style={{
        WebkitMask: "url('/cashsaved-icon.svg') center / contain no-repeat",
        mask: "url('/cashsaved-icon.svg') center / contain no-repeat",
      }}
    />
  );
}
