import React from "react";

interface IconProps {
  className?: string;
}

export function KaviaApertureMark({ className = "h-8 w-8" }: IconProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="18" cy="18" r="16" stroke="currentColor" strokeWidth="1.25" />
      <circle cx="18" cy="18" r="7" stroke="currentColor" strokeWidth="1.25" />
      <path
        d="M18 2L22.5 11.5M34 18L24.5 22.5M18 34L13.5 24.5M2 18L11.5 13.5"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function ServiceGlyph({
  type,
  className = "h-6 w-6",
}: {
  type: "solo" | "campus" | "heritage" | "couple" | "group" | "video";
  className?: string;
}) {
  switch (type) {
    case "solo":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M5.5 19.5C6.5 15.8 9 14 12 14C15 14 17.5 15.8 18.5 19.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path d="M9 3.5L12 2L15 3.5" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case "campus":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="M3 9.5L12 4.5L21 9.5L12 14.5L3 9.5Z" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6.5 11.5V16.5C8.5 18 15.5 18 17.5 16.5V11.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M21 9.5V15.5" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "heritage":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <path d="M4 20H20" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6 20V10.5C6 7.5 8.7 5 12 5C15.3 5 18 7.5 18 10.5V20" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10 20V14C10 12.9 10.9 12 12 12C13.1 12 14 12.9 14 14V20" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "couple":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <circle cx="9" cy="8.5" r="2.8" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="15.5" cy="9.5" r="2.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M4 19C4.7 15.8 6.6 14.5 9 14.5C11.4 14.5 13.1 15.8 13.7 19" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M13.5 15.2C14.1 14.9 14.8 14.8 15.5 14.8C17.6 14.8 19.3 16 20 19" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "group":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="8.5" cy="11" r="1.6" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="12" cy="10" r="1.8" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="15.5" cy="11" r="1.6" stroke="currentColor" strokeWidth="1.3" />
          <path d="M6.5 16.5C7.2 14.7 8.4 14 12 14C15.6 14 16.8 14.7 17.5 16.5" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      );
    case "video":
      return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
          <rect x="3" y="6.5" width="13.5" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M16.5 10.5L21 8V16L16.5 13.5V10.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8.5 10L12 12L8.5 14V10Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function CameraTierGlyph({ className = "h-6 w-6" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M4 8.5H7.2L8.8 6H15.2L16.8 8.5H20V18.5H4V8.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13.5" r="3.2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function SunIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2.5V5M12 19V21.5M4.93 4.93L6.7 6.7M17.3 17.3L19.07 19.07M2.5 12H5M19 12H21.5M4.93 19.07L6.7 17.3M17.3 6.7L19.07 4.93"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MoonIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RefreshIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M20 12a8 8 0 1 1-2.34-5.66L20 8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M20 4v4.5h-4.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
