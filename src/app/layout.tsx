import type { Metadata } from "next";
import "./globals.css";
import { Inter, Figtree } from "next/font/google";
import { cn } from "@/lib/utils";

const figtree = Figtree({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "CashSaved",
  description: "Financial management platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={cn("font-sans", figtree.variable)}>
      <body>
        {children}
      </body>
    </html>
  );
}