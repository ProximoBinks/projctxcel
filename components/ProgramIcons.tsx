import type { ReactNode, SVGProps } from "react";

// Bold line-art icons drawn for the program cards. They sit large in each
// card's bottom-right corner as a background graphic, so they are drawn on a
// 64-unit grid with heavy rounded strokes that still read when cropped.

type ProgramIconProps = SVGProps<SVGSVGElement>;

function IconFrame({ children, ...props }: ProgramIconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

/** Year 4–10: a chart climbing up and to the right. */
export function GrowthChartIcon(props: ProgramIconProps) {
  return (
    <IconFrame {...props}>
      <path d="M10 8v46h46" />
      <path d="M18 44l10-11 8 6 14-17" />
      <path d="M42 22h8v8" />
      <circle cx="28" cy="33" r="2" fill="currentColor" />
      <circle cx="36" cy="39" r="2" fill="currentColor" />
    </IconFrame>
  );
}

/** SACE: an open book. */
export function OpenBookIcon(props: ProgramIconProps) {
  return (
    <IconFrame {...props}>
      <path d="M32 18c-6-5-14-6-22-5v35c8-1 16 0 22 5 6-5 14-6 22-5V13c-8-1-16 0-22 5z" />
      <path d="M32 18v35" />
      <path d="M16 23c3.5 0 7 .7 10 2" />
      <path d="M16 31c3.5 0 7 .7 10 2" />
      <path d="M38 25c3-1.3 6.5-2 10-2" />
      <path d="M38 33c3-1.3 6.5-2 10-2" />
    </IconFrame>
  );
}

/** UCAT & Interview: a stethoscope. */
export function StethoscopeIcon(props: ProgramIconProps) {
  return (
    <IconFrame {...props}>
      <path d="M14 8h6" />
      <path d="M34 8h6" />
      <path d="M17 8v14a10 10 0 0 0 20 0V8" />
      <path d="M27 32v6a11 11 0 0 0 22 0v-6" />
      <circle cx="49" cy="27" r="5" />
      <circle cx="49" cy="27" r="1" fill="currentColor" />
    </IconFrame>
  );
}

/** Subject Classes: a chalkboard on an easel. */
export function ChalkboardIcon(props: ProgramIconProps) {
  return (
    <IconFrame {...props}>
      <rect x="8" y="10" width="48" height="32" rx="3" />
      <path d="M16 21h12" />
      <path d="M16 29h20" />
      <path d="M40 21l8 8" />
      <path d="M48 21l-8 8" />
      <path d="M22 42l-6 14" />
      <path d="M42 42l6 14" />
      <path d="M32 42v8" />
    </IconFrame>
  );
}

/** Meducate UCAT: a computer screen with a score trending up. */
export function MonitorIcon(props: ProgramIconProps) {
  return (
    <IconFrame {...props}>
      <rect x="8" y="10" width="48" height="32" rx="4" />
      <path d="M17 33l8-8 6 5 11-11" />
      <path d="M36 19h6v6" />
      <path d="M27 42l-2 10" />
      <path d="M37 42l2 10" />
      <path d="M20 53h24" />
    </IconFrame>
  );
}

/** Interview Crash Course: two speech bubbles in conversation. */
export function ConversationIcon(props: ProgramIconProps) {
  return (
    <IconFrame {...props}>
      <path d="M11 10h26a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5H22l-9 7v-7h-2a5 5 0 0 1-5-5V15a5 5 0 0 1 5-5z" />
      <path d="M48 22h4a5 5 0 0 1 5 5v13a5 5 0 0 1-5 5h-1v7l-9-7H31a5 5 0 0 1-5-5v-1" />
      <circle cx="16" cy="21.5" r="1.5" fill="currentColor" />
      <circle cx="24" cy="21.5" r="1.5" fill="currentColor" />
      <circle cx="32" cy="21.5" r="1.5" fill="currentColor" />
    </IconFrame>
  );
}
