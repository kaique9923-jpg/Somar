Somar.define('utils/money', function (require) {
  // Valores são guardados em centavos (inteiros) para evitar erros de arredondamento.
  const fmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

  function formatBRL(cents) {
    return fmt.format((cents || 0) / 100);
  }

  // "1.234,56" | "1234.56" | "12" -> centavos
  function parseToCents(text) {
    if (typeof text === 'number') return Math.round(text * 100);
    let s = String(text || '').trim().replace(/[^\d,.-]/g, '');
    if (!s) return 0;
    const neg = s.startsWith('-');
    s = s.replace(/-/g, '');
    const lastComma = s.lastIndexOf(',');
    const lastDot = s.lastIndexOf('.');
    const decSep = lastComma > lastDot ? ',' : (lastDot > -1 && s.length - lastDot - 1 <= 2 ? '.' : null);
    let intPart = s;
    let decPart = '';
    if (decSep) {
      const i = s.lastIndexOf(decSep);
      intPart = s.slice(0, i);
      decPart = s.slice(i + 1);
    }
    intPart = intPart.replace(/[.,]/g, '') || '0';
    decPart = (decPart.replace(/[.,]/g, '') + '00').slice(0, 2);
    const cents = parseInt(intPart, 10) * 100 + parseInt(decPart, 10);
    return neg ? -cents : cents;
  }

  // Máscara de digitação: os dígitos entram pela direita (estilo app de banco).
  function maskFromDigits(digits) {
    const n = parseInt(String(digits).replace(/\D/g, '') || '0', 10);
    return (n / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  return { formatBRL, parseToCents, maskFromDigits };
});
