import { Button as BaseButton } from "@base-ui/react/button";

import { sfx } from "@/lib/sfx";

export interface ButtonProps extends Omit<BaseButton.Props, "className"> {
  variant?: "primary" | "utility";
  className?: string;
}

export function Button({ variant = "utility", className = "", onClick, ...props }: ButtonProps) {
  return (
    <BaseButton
      {...props}
      onClick={(event) => {
        sfx("tap");
        onClick?.(event);
      }}
      className={`focus-visible:outline-primary inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 px-5 py-2.5 text-base leading-6 font-medium transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 active:translate-y-px active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 data-disabled:pointer-events-none data-disabled:opacity-40 motion-reduce:transform-none motion-reduce:transition-none ${variant === "primary" ? "bg-primary shadow-soft hover:bg-primary-active rounded-full text-white" : "border-hairline bg-canvas text-ink-2 hover:bg-paper rounded-md border"} ${className}`}
    />
  );
}
