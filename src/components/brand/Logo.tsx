import Link from "next/link";
import type { SVGProps } from "react";

export interface LogoMarkProps extends SVGProps<SVGSVGElement> {
  readonly title?: string;
}

export function LogoMark({ title, ...props }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M27 12 V25.5 C27 29.2 24.2 31.8 20.5 31.8 C17.2 31.8 14.7 29.8 13.8 27.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="27" cy="7.4" r="2.6" fill="#6366f1" />
    </svg>
  );
}

export interface BrandLockupProps {
  readonly href?: string;
  readonly onClick?: () => void;
}

export function BrandLockup({ href = "/", onClick }: BrandLockupProps) {
  return (
    <Link href={href} className="brand-lockup" aria-label="JSA home" onClick={onClick}>
      <span className="brand-mark"><LogoMark /></span>
      <span className="brand-copy">
        <strong>JSA</strong>
        <small>JavaScript Analytics</small>
      </span>
    </Link>
  );
}
