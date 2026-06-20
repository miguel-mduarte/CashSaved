// Script bloqueante (roda antes da pintura) para aplicar o tema salvo e evitar
// flash de tema errado. Padrão é escuro quando não há preferência salva.
const script = `(function(){try{var t=localStorage.getItem('theme');var d=t?t==='dark':true;document.documentElement.classList.toggle('dark',d);}catch(e){document.documentElement.classList.add('dark');}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
