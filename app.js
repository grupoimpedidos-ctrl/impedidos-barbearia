// ============================================================================
// IMPEDIDOS BARBEARIA - SISTEMA COMPLETO DE GESTÃO & OPERAÇÃO (app.js)
// ============================================================================

// Limpa qualquer Service Worker antigo travado em cache
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(regs => {
    regs.forEach(reg => reg.unregister());
  });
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

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || defaultState;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  renderAll();
}

function fmtMoney(v) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function nowStr() {
  return new Date().toLocaleString('pt-BR');
}

function nextMovCode() {
  state.seqMov = (state.seqMov || 1135) + 1;
  return `#MOV-${state.seqMov}`;
}

function genCode(prefix) {
  return `${prefix}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}

// ============================================================================
// NAVEGAÇÃO, TEMA E PERFIS (ADM / EQUIPE)
// ============================================================================
document.getElementById('btnTema').addEventListener('click', (e) => {
  document.body.classList.toggle('light-theme');
  e.target.textContent = document.body.classList.contains('light-theme') ? 'TEMA ESCURO' : 'TEMA CLARO';
});

document.getElementById('btnToggleMenu').addEventListener('click', () => {
  const menu = document.getElementById('painelMenuAdm');
  if (menu) menu.classList.toggle('hidden');
});

document.getElementById('btnAlternarPerfil').addEventListener('click', (e) => {
  const adm = document.getElementById('modoAdm');
  const eq = document.getElementById('modoEquipe');
  const isAdmVisible = !adm.classList.contains('hidden');
  if (isAdmVisible) {
    adm.classList.add('hidden');
    eq.classList.remove('hidden');
    e.target.textContent = 'MODO GESTÃO (ADM)';
  } else {
    eq.classList.add('hidden');
    adm.classList.remove('hidden');
    e.target.textContent = 'MODO EQUIPE';
  }
});

function switchAdmView(viewId) {
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.menu-item').forEach(btn => btn.classList.remove('active'));
  const target = document.getElementById(viewId);
  if (target) target.classList.add('active');
  const btn = document.querySelector(`.menu-item[data-view="${viewId}"]`);
  if (btn) btn.classList.add('active');
}

document.querySelectorAll('.menu-item').forEach(btn => {
  btn.addEventListener('click', () => switchAdmView(btn.dataset.view));
});

document.getElementById('btnAtalhoComanda').addEventListener('click', () => switchAdmView('view-atendimentos'));
document.getElementById('btnAtalhoCaixa').addEventListener('click', () => switchAdmView('view-caixa'));
document.getElementById('btnTopPendencias').addEventListener('click', () => switchAdmView('view-ocorrencias'));

// Acordeões do Portal da Equipe
document.querySelectorAll('.accordion-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const body = document.getElementById(btn.dataset.acc);
    if (body) body.classList.toggle('open');
  });
});

// ============================================================================
// CAIXA: ABRIR, PASSAR, FECHAR E CONFERÊNCIA DE ESTOQUE
// ============================================================================
document.getElementById('btnAbrirLoja').addEventListener('click', () => {
  if (state.lojaAberta) return alert('A loja já está com turno aberto.');
  const op = document.getElementById('cxOperador').value;
  const troco = parseFloat(document.getElementById('cxTroco').value) || 0;
  const sinuca = parseInt(document.getElementById('cxSinucaIni').value) || 0;

  state.lojaAberta = true;
  state.operadorAtual = op;
  state.fundoTroco = troco;
  state.sinucaInicial = sinuca;

  state.movimentacoes.unshift({
    id: Date.now(),
    codigo: nextMovCode(),
    tipo: 'ABRIR LOJA',
    descricao: `Abertura de Turno · Fundo de Troco ${fmtMoney(troco)} · Contador Sinuca: ${sinuca}`,
    cliente: '-',
    barbeiro: op,
    operador: op,
    pagamento: 'Dinheiro',
    bruto: troco,
    taxa: 0,
    liquido: troco,
    data: nowStr()
  });

  alert('Loja aberta com sucesso!');
  saveState();
});

document.getElementById('btnPassarCaixa').addEventListener('click', () => {
  if (!state.lojaAberta) return alert('Abra o caixa antes de trocar o responsável.');
  const novoOp = document.getElementById('cxOperador').value;
  const anterior = state.operadorAtual;
  state.operadorAtual = novoOp;

  state.movimentacoes.unshift({
    id: Date.now(),
    codigo: nextMovCode(),
    tipo: 'PASSAGEM DE CAIXA',
    descricao: `Troca de responsável: ${anterior} → ${novoOp}`,
    cliente: '-',
    barbeiro: novoOp,
    operador: novoOp,
    pagamento: '-',
    bruto: 0,
    taxa: 0,
    liquido: 0,
    data: nowStr()
  });

  alert(`Caixa passado para ${novoOp}!`);
  saveState();
});

document.getElementById('btnFecharLoja').addEventListener('click', () => {
  if (!state.lojaAberta) return alert('O caixa já está fechado.');
  const op = state.operadorAtual;
  state.lojaAberta = false;

  state.movimentacoes.unshift({
    id: Date.now(),
    codigo: nextMovCode(),
    tipo: 'FECHAMENTO DE CAIXA',
    descricao: `Turno encerrado por ${op}`,
    cliente: '-',
    barbeiro: op,
    operador: op,
    pagamento: '-',
    bruto: 0,
    taxa: 0,
    liquido: 0,
    data: nowStr()
  });

  alert('Caixa fechado com sucesso!');
  saveState();
});

document.getElementById('btnSalvarConferencia').addEventListener('click', () => {
  const inputs = document.querySelectorAll('.conf-prod-input');
  let divergencias = 0;

  inputs.forEach(inp => {
    const prodId = Number(inp.dataset.id);
    const contado = parseInt(inp.value);
    const prod = state.produtos.find(p => p.id === prodId);
    if (prod && !isNaN(contado)) {
      const diff = contado - prod.qtd;
