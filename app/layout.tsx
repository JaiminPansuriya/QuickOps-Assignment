import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuickOps | Ops Queue",
  description: "Triage operational requests and balance team capacity.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
