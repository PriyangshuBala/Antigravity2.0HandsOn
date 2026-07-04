import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aether Design System - Premium Components",
  description: "Next.js Tailwind CSS v4 Design Showcase featuring Glassmorphism, Neon Gradients, and Micro-animations",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable}`}>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
