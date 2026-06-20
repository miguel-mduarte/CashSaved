import Script from "next/script";

// Script bloqueante (roda antes da pintura/hidratação) para aplicar o tema salvo
// e evitar flash de tema errado. Padrão é escuro quando não há preferência.
// Usa next/script com `beforeInteractive` para não renderizar um <script> cru na
// árvore React (que dispara aviso no React 19 e desalinha a hidratação).
const script = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':true;document.documentElement.classList.toggle('dark',d);}catch(e){document.documentElement.classList.add('dark');}})();`;

export function ThemeScript() {
  return (
    <Script id="cs-theme-init" strategy="beforeInteractive">
      {script}
    </Script>
  );
}
