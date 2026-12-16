// ============================================================================
// IMPEDIDOS BARBEARIA - SISTEMA COMPLETO DE GESTÃO & OPERAÇÃO (app.js)
// Versão Blindada + Leitor Exato para Backup (barbearia-backup.json)
// ============================================================================

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(regs => {
    regs.forEach(reg => reg.unregister());
  }).catch(() => {});
}

const STORAGE_KEY = 'impedidos_barbearia_full_v1';

const defaultState = {
  lojaAberta: false,
  operadorAtual: 'João Vitor Rodriguez da Silva',
  fundoTroco: 150.00,
  sinucaInicial: 0,
  colaboradores: [
    { id: 1, nome: 'João Vitor Rodriguez da Silva', cargo: 'Operador / Barbeiro', comissao: 50 },
    { id: 2, nome: 'Renan Vitor', cargo: 'Barbeiro', comissao: 50 },
    { id: 3, nome: 'Janelson', cargo: 'Barbeiro', comissao: 50 },
    { id: 4, nome: 'Bruno Ferreira Gomes', cargo: 'Barbeiro', comissao: 50 }
  ],
  servicos: [
    { id: 1, nome: '01 - Corte Degradê', valor: 35.00 },
    { id: 2, nome: '01 - Corte Máquina e Tesoura', valor: 30.00 },
    { id: 3, nome: 'Corte Navalhado', valor: 35.00 },
    { id: 4, nome: 'Corte Navalhado + Alisamento (Graxa)', valor: 65.00 },
    { id: 5, nome: 'Sobrancelha', valor: 10.00 },
    { id: 6, nome: 'Barba', valor: 25.00 },
    { id: 7, nome: 'Corte Infantil', valor: 25.00 }
  ],
  produtos: [
    { id: 1, nome: 'Nenhum Produto', custo: 0, venda: 0, qtd: 999, min: 0 },
    { id: 2, nome: 'Ficha de Sinuca', custo: 0, venda: 1.98, qtd: 999, min: 0 },
    { id: 3, nome: 'Cerveja Brahma Chopp 269 ml', custo: 2.50, venda: 5.00, qtd: 5, min: 6 },
    { id: 4, nome: 'Cerveja Amstel 269 ml', custo: 2.50, venda: 5.00, qtd: 6, min: 6 },
    { id: 5, nome: 'Água com Gás Cristal', custo: 1.10, venda: 2.50, qtd: 10, min: 5 },
    { id: 6, nome: 'Água com Gás Indaiá', custo: 1.10, venda: 2.50, qtd: 10, min: 5 },
    { id: 7, nome: 'Água sem Gás Lebrinha', custo: 1.00, venda: 2.00, qtd: 3, min: 5 },
    { id: 8, nome: 'Energético Gatorade Uva 500ml', custo: 5.50, venda: 10.00, qtd: 2, min: 4 },
    { id: 9, nome: 'Refrigerante Coca-Cola 220 ml', custo: 2.10, venda: 4.00, qtd: 6, min: 6 },
    { id: 10, nome: 'Pomada Barba Macho 155 g', custo: 14.00, venda: 28.00, qtd: 4, min: 2 }
  ],
  movimentacoes: [],
  saidas: [],
  pendencias: [],
  contaCliente: [],
  diarioEquipe: [],
  conferenciasEstoque: [],
  reservas: {
    reposicaoEstoque: 0,
    fundoInvestimento: 0
  },
  seqMov: 1135
};

// ============================================================================
// HELPERS DE SEGURANÇA
// ============================================================================
function $(id) {
  return document.getElementById(id);
}

function bindEvent(id, event, handler) {
  const el = $(id);
  if (el) {
    el.addEventListener(event, handler);
  }
}

function setText(id, text) {
  const el = $(id);
  if (el) el.textContent = text;
}

function setHtml(id, html) {
  const el = $(id);
  if (el) el.innerHTML = html;
}

function sanitizeState(raw) {
  const base = JSON.parse(JSON.stringify(defaultState));
  if (!raw || typeof raw !== 'object') return base;

  return {
    lojaAberta: Boolean(raw.lojaAberta),
    operadorAtual: typeof raw.operadorAtual === 'string' && raw.operadorAtual.trim()
      ? raw.operadorAtual
      : base.operadorAtual,
    fundoTroco: Number(raw.fundoTroco) || 0,
    sinucaInicial: Number(raw.sinucaInicial) || 0,
    colaboradores: Array.isArray(raw.colaboradores) && raw.colaboradores.length > 0
      ? raw.colaboradores
      : base.colaboradores,
    servicos: Array.isArray(raw.servicos) && raw.servicos.length > 0
      ? raw.servicos
      : base.servicos,
    produtos: Array.isArray(raw.produtos) && raw.produtos.length > 0
      ? raw.produtos
      : base.produtos,
    movimentacoes: Array.isArray(raw.movimentacoes) ? raw.movimentacoes : [],
    saidas: Array.isArray(raw.saidas) ? raw.saidas : [],
    pendencias: Array.isArray(raw.pendencias) ? raw.pendencias : [],
    contaCliente: Array.isArray(raw.contaCliente) ? raw.contaCliente : [],
    diarioEquipe: Array.isArray(raw.diarioEquipe) ? raw.diarioEquipe : [],
    conferenciasEstoque: Array.isArray(raw.conferenciasEstoque) ? raw.conferenciasEstoque : [],
    reservas: {
      reposicaoEstoque: Number(raw.reservas?.reposicaoEstoque) || 0,
      fundoInvestimento: Number(raw.reservas?.fundoInvestimento) || 0
    },
    seqMov: Number(raw.seqMov) || 1135
  };
}

function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return sanitizeState(null);
    return sanitizeState(JSON.parse(saved));
  } catch (err) {
    return sanitizeState(null);
  }
}

let state = loadInitialState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    alert('Atenção: não foi possível salvar no navegador (memória cheia). Exporte um backup JSON.');
  }
  renderAll();
}

function fmtMoney(v) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function nowStr() {
  return new Date().toLocaleString('pt-BR');
}

function nextMovCode() {
  state.seqMov = (state.seqMov || 11
