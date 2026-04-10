import { cn } from "@/lib/utils";
import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helper?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, helper, id, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={id} className="text-sm font-medium text-white/80">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-2.5 text-white placeholder:text-white/30",
            "focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400/50",
            "transition-all duration-150",
            error && "border-red-400/60 focus:ring-red-400/40",
            className
          )}
          {...props}
        />
        {error && <p className="text-xs text-red-400">{error}</p>}
        {helper && !error && <p className="text-xs text-white/40">{helper}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
export { Input };
