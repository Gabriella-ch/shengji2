import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Audit AI Platform",
  description: "Intelligent Audit Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh" suppressHydrationWarning>
      <body className="antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
