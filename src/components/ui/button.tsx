import type { ComponentProps } from "react";

const variants = {
  /** Square icon button on the canvas toolbar. */
  icon: "size-9 rounded-md hover:bg-gray-100",
  /** Small text button inside messages. */
  text: "rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-700",
  /** Large floating action. */
  floating: "size-12 rounded-xl bg-white shadow-lg hover:bg-gray-50",
  /** Text on the canvas that opens a menu. */
  label:
    "gap-2 rounded-xl bg-white px-4 py-2 text-sm shadow-lg hover:bg-gray-50",
  /** One choice in a menu. */
  menuItem: "gap-2 rounded-md px-3 py-2 text-sm hover:bg-gray-100",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
};

export function Button({
  variant = "text",
  type = "button",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
