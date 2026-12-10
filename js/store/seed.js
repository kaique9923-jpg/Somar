Somar.define('store/seed', function (require) {
  // Dados iniciais criados na primeira abertura.
  const PROFILES = [
    { name: 'Kaique', theme: 'dark', color: '#7c3aed' },
    { name: 'Débora', theme: 'light', color: '#c084fc' },
  ];

  // [nome, ícone, cor, subcategorias]
  const EXPENSE_CATEGORIES = [
    ['Alimentação', '🍽️', '#f97316', ['Mercado', 'Restaurante', 'Delivery', 'Padaria']],
    ['Moradia', '🏠', '#8b5cf6', ['Aluguel', 'Condomínio', 'Energia', 'Água', 'Internet', 'Manutenção']],
    ['Transporte', '🚗', '#0ea5e9', ['Combustível', 'App de transporte', 'Transporte público', 'Estacionamento']],
    ['Saúde', '💊', '#ef4444', ['Farmácia', 'Consultas', 'Plano de saúde']],
    ['Educação', '📚', '#14b8a6', ['Cursos', 'Livros']],
    ['Lazer', '🎉', '#ec4899', ['Passeios', 'Viagens', 'Streaming']],
    ['Compras', '🛍️', '#eab308', ['Roupas', 'Eletrônicos', 'Casa']],
    ['Cuidados pessoais', '💇', '#a855f7', []],
    ['Pets', '🐾', '#84cc16', []],
    ['Impostos e taxas', '🧾', '#64748b', []],
    ['Outros', '📦', '#6b7280', []],
  ];

  const INCOME_CATEGORIES = [
    ['Salário', '💼', '#22c55e', []],
    ['Freelance', '🧑‍💻', '#10b981', []],
    ['Investimentos', '📈', '#06b6d4', ['Rendimentos', 'Dividendos']],
    ['Presente', '🎁', '#f472b6', []],
    ['Reembolso', '↩️', '#a3a3a3', []],
    ['Outros', '💰', '#6b7280', []],
  ];

  const ACCOUNT_TYPES = [
    { value: 'checking', label: 'Conta corrente', icon: '🏦' },
    { value: 'savings', label: 'Poupança', icon: '🐷' },
    { value: 'wallet', label: 'Carteira', icon: '👛' },
    { value: 'investment', label: 'Investimento', icon: '📈' },
  ];

  const PALETTE = ['#7c3aed', '#a855f7', '#ec4899', '#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#14b8a6', '#0ea5e9', '#3b82f6', '#64748b'];

  return { PROFILES, EXPENSE_CATEGORIES, INCOME_CATEGORIES, ACCOUNT_TYPES, PALETTE };
});
