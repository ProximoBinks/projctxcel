import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin | Simple Tuition", template: "%s | Simple Tuition" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
