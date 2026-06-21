import type { Metadata } from "next";
import "./globals.css";
import { Figtree } from "next/font/google";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";
import { ThemeScript } from "@/components/theme/theme-script";

const figtree = Figtree({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "Ponk — Inteligência Financeira",
  description: "Gestão financeira inteligente",
  icons: {
    icon: [
      {
        url: "/cashsaved-192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
    apple: "/cashsaved-192.png",
  },
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={cn("font-sans", figtree.variable)}
      suppressHydrationWarning
    >
      <body>
        <ThemeScript />
        {children}
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
