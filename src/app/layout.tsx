import type { Metadata } from "next";
import "./globals.css";
import { Figtree } from "next/font/google";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";
import Script from "next/script";

// Executado antes da hidratação para respeitar o tema salvo.
const themeScript = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':true;document.documentElement.classList.toggle('dark',d);}catch(e){document.documentElement.classList.add('dark');}})();`;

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
        <Script id="cs-theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
        {children}
        <Toaster richColors position="bottom-right" />
      </body>
    </html>
  );
}
