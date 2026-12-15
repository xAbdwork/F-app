import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Farooquies — Many generations. One family.",
  description: "A private family home for sharing everyday moments and preserving your family's story.",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Farooquies" },
  icons: { icon: "/icon.svg", apple: "/apple-touch-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
