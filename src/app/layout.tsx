import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wikan Architecture Portfolio",
  description: "Personal architecture & design portfolio website.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-black antialiased">
        {children}
      </body>
    </html>
  );
}
