import type { Metadata } from "next";

// Student portal pages are private: keep every one of them out of search
// results, and don't let them inherit the homepage canonical.
export const metadata: Metadata = {
  title: { default: "Student Portal | Simple Tuition", template: "%s | Simple Tuition" },
  robots: { index: false, follow: false },
};

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return children;
}
