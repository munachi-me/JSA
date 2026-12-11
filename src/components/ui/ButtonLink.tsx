import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { ButtonSize, ButtonVariant } from "./primitives";

export type ButtonLinkProps = ComponentProps<typeof Link> & {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
};

export function ButtonLink({ variant = "secondary", size = "md", className, ...props }: ButtonLinkProps) {
  return <Link className={cn("btn", `btn-${variant}`, `btn-${size}`, className)} {...props} />;
}
