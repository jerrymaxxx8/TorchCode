import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TorchCode",
  description: "🔥 LeetCode for PyTorch",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-full flex flex-col overflow-hidden">{children}</body>
    </html>
  );
}
