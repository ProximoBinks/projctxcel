import type { Metadata } from "next";

// Tutor portal pages are private: keep every one of them out of search
// results, and don't let them inherit the homepage canonical.
export const metadata: Metadata = {
  title: { default: "Tutor Portal | Simple Tuition", template: "%s | Simple Tuition" },
  robots: { index: false, follow: false },
};

export default function TutorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
