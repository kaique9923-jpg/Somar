Somar.define('utils/dates', function (require) {
  // Datas de transação são "YYYY-MM-DD" (coluna date). Carimbos de tempo são ISO 8601 em UTC.
  const pad = (n) => String(n).padStart(2, '0');

  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function nowISO() {
    return new Date().toISOString();
  }

  function currentMonth() {
    return todayISO().slice(0, 7);
  }

  function shiftMonth(month, delta) {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }

  function monthLabel(month) {
    const [y, m] = month.split('-').map(Number);
    const s = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function lastDayOfMonth(month) {
    const [y, m] = month.split('-').map(Number);
    return `${month}-${pad(new Date(y, m, 0).getDate())}`;
  }

  function dayLabel(iso) {
    const today = todayISO();
    const [y, m, d] = iso.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const yest = new Date(); yest.setDate(yest.getDate() - 1);
    const yISO = `${yest.getFullYear()}-${pad(yest.getMonth() + 1)}-${pad(yest.getDate())}`;
    if (iso === today) return 'Hoje';
    if (iso === yISO) return 'Ontem';
    const s = date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'short' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function shortDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }

  return { todayISO, nowISO, currentMonth, shiftMonth, monthLabel, lastDayOfMonth, dayLabel, shortDate };
});
