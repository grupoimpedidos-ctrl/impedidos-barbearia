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
      if (diff !== 0) {
        divergencias++;
        state.pendencias.unshift({
          id: Date.now() + prodId,
          codigo: genCode('OC'),
          status: 'ABERTA / EM ANÁLISE',
          categoria: 'DIVERGÊNCIA DE ESTOQUE',
          assunto: `${prod.nome} · ESPERADO ${prod.qtd} UN. · CONTADO ${contado} UN. · DIFERENÇA ${diff} UN.`,
          colaborador: state.operadorAtual,
          valor: Math.abs(diff * prod.venda),
          data: nowStr()
        });
      }
      prod.qtd = contado;
    }
  });

  alert(divergencias > 0
    ? `Conferência salva! Foram geradas ${divergencias} pendência(s) de auditoria por divergência de estoque.`
    : 'Conferência salva sem divergências!');
  saveState();
});

// ============================================================================
// SAÍDAS E RETIRADAS
// ============================================================================
document.getElementById('btnLancarSaida').addEventListener('click', () => {
  const categoria = document.getElementById('saidaCategoria').value;
  const colaborador = document.getElementById('saidaColaborador').value;
  const desc = document.getElementById('saidaDesc').value.trim();
  const valor = parseFloat(document.getElementById('saidaValor').value) || 0;

  if (!desc || valor <= 0) return alert('Informe a descrição e um valor válido para a saída.');

  state.saidas.unshift({
    id: Date.now(),
    codigo: nextMovCode(),
    categoria,
    colaborador,
    desc,
    valor,
    operador: state.operadorAtual,
    data: nowStr()
  });

  state.movimentacoes.unshift({
    id: Date.now() + 1,
    codigo: nextMovCode(),
    tipo: 'RETIRADA / SAÍDA',
    descricao: `${categoria} · ${desc} (${colaborador})`,
    cliente: '-',
    barbeiro: colaborador,
    operador: state.operadorAtual,
    pagamento: 'Dinheiro',
    bruto: -valor,
    taxa: 0,
    liquido: -valor,
    data: nowStr()
  });

  document.getElementById('saidaDesc').value = '';
  document.getElementById('saidaValor').value = '';
  alert('Saída lançada no caixa!');
  saveState();
});

// ============================================================================
// ATENDIMENTOS, COMANDAS, TAXAS E GORJETAS
// ============================================================================
function atualizarValorComandaPreview() {
  const srvId = Number(document.getElementById('cmdServico').value);
  const prodId = Number(document.getElementById('cmdProduto').value);
  const srv = state.servicos.find(s => s.id === srvId);
  const prod = state.produtos.find(p => p.id === prodId);
  const total = (srv ? srv.valor : 0) + (prod ? prod.venda : 0);
  document.getElementById('cmdValorComanda').value = total.toFixed(2);
  document.getElementById('cmdValorPago').value = total.toFixed(2);
}

document.getElementById('cmdServico').addEventListener('change', atualizarValorComandaPreview);
document.getElementById('cmdProduto').addEventListener('change', atualizarValorComandaPreview);

document.getElementById('btnConfirmarComanda').addEventListener('click', () => {
  const cliente = document.getElementById('cmdCliente').value.trim() || 'Cliente Balcão';
  const barbeiro = document.getElementById('cmdBarbeiro').value;
  const srvId = Number(document.getElementById('cmdServico').value);
  const prodId = Number(document.getElementById('cmdProduto').value);
  const pgtoSel = document.getElementById('cmdPagamento');
  const pagamento = pgtoSel.value;
  const taxaPct = parseFloat(pgtoSel.options[pgtoSel.selectedIndex].dataset.taxa) || 0;

  const valorComanda = parseFloat(document.getElementById('cmdValorComanda').value) || 0;
  const valorPago = parseFloat(document.getElementById('cmdValorPago').value) || valorComanda;

  if (valorComanda <= 0) return alert('Selecione um serviço ou produto com valor maior que zero.');

  const srv = state.servicos.find(s => s.id === srvId);
  const prod = state.produtos.find(p => p.id === prodId);

  // Baixa no estoque se houver produto
  if (prod && prod.id > 1 && prod.qtd < 900) {
    prod.qtd = Math.max(0, prod.qtd - 1);
  }

  const taxaValor = Number((valorComanda * (taxaPct / 100)).toFixed(2));
  const liquido = Number((valorComanda - taxaValor).toFixed(2));
  const cod = nextMovCode();

  // Reserva de 5% Fundo de Investimento
  state.reservas.fundoInvestimento += Number((liquido * 0.05).toFixed(2));

  if (pagamento === 'Conta Cliente (Fiado)') {
    state.contaCliente.unshift({
      id: Date.now(),
      codigo: cod,
      cliente,
      descricao: `${srv ? srv.nome : ''} ${prod && prod.id > 1 ? '+ ' + prod.nome : ''}`.trim(),
      valor: valorComanda,
      data: nowStr(),
      pago: false
    });
  }

  state.movimentacoes.unshift({
    id: Date.now(),
    codigo: cod,
    tipo: srv ? 'ATENDIMENTO' : 'VENDA',
    descricao: `${srv ? srv.nome : ''} ${prod && prod.id > 1 ? '+ ' + prod.nome : ''}`.trim(),
    valorServico: srv ? srv.valor : 0,
    valorProduto: prod ? prod.venda : 0,
    cliente,
    barbeiro,
    operador: state.operadorAtual,
    pagamento,
    bruto: valorComanda,
    taxa: taxaValor,
    liquido,
    data: nowStr()
  });

  // Se o cliente pagou a mais -> gera pendência de classificação de Gorjeta / Valor Extra
  if (valorPago > valorComanda) {
    const extra = Number((valorPago - valorComanda).toFixed(2));
    state.pendencias.unshift({
      id: Date.now() + 5,
      codigo: genCode('PEND'),
      status: 'GORJETA / VALOR EXTRA',
      categoria: 'RATEIO DE GORJETA',
      assunto: `Comanda ${cod} (${cliente}) · Pago ${fmtMoney(valorPago)} para comanda de ${fmtMoney(valorComanda)} · Extra: ${fmtMoney(extra)}`,
      colaborador: 'TODOS DO RATEIO',
      valor: extra,
      data: nowStr()
    });
  }

  document.getElementById('cmdCliente').value = '';
  alert(`Registro ${cod} confirmado com sucesso!`);
  saveState();
});

// ============================================================================
// ESTOQUE, CADASTROS, PENDÊNCIAS E BACKUP
// ============================================================================
document.getElementById('btnAddProduto').addEventListener('click', () => {
  const nome = document.getElementById('prodNome').value.trim();
  const custo = parseFloat(document.getElementById('prodCusto').value) || 0;
  const venda = parseFloat(document.getElementById('prodVenda').value) || 0;
  const qtd = parseInt(document.getElementById('prodQtd').value) || 0;
  const min = parseInt(document.getElementById('prodMin').value) || 0;

  if (!nome || venda <= 0) return alert('Preencha o nome e o preço de venda do produto.');
  state.produtos.push({ id: Date.now(), nome, custo, venda, qtd, min });
  state.reservas.reposicaoEstoque += Number((custo * qtd).toFixed(2));

  document.getElementById('prodNome').value = '';
  alert('Produto salvo no estoque!');
  saveState();
});

document.getElementById('btnSalvarColab').addEventListener('click', () => {
  const nome = document.getElementById('cadColabNome').value.trim();
  const cargo = document.getElementById('cadColabCargo').value.trim() || 'Barbeiro';
  const comissao = parseFloat(document.getElementById('cadColabComis').value) || 50;
  if (!nome) return alert('Informe o nome do colaborador.');
  state.colaboradores.push({ id: Date.now(), nome, cargo, comissao });
  document.getElementById('cadColabNome').value = '';
  alert('Colaborador cadastrado!');
  saveState();
});

document.getElementById('btnSalvarSrv').addEventListener('click', () => {
  const nome = document.getElementById('cadSrvNome').value.trim();
  const valor = parseFloat(document.getElementById('cadSrvValor').value) || 0;
  if (!nome || valor <= 0) return alert('Informe o nome e o valor do serviço.');
  state.servicos.push({ id: Date.now(), nome, valor });
  document.getElementById('cadSrvNome').value = '';
  document.getElementById('cadSrvValor').value = '';
  alert('Serviço cadastrado!');
  saveState();
});

document.getElementById('btnCriarPendencia').addEventListener('click', () => {
  const colaborador = document.getElementById('pendColab').value;
  const assunto = document.getElementById('pendAssunto').value;
  const valor = parseFloat(document.getElementById('pendValor').value) || 0;
  const msg = document.getElementById('pendMsg').value.trim();
  if (!msg) return alert('Escreva a mensagem ou título da pendência.');

  state.pendencias.unshift({
    id: Date.now(),
    codigo: genCode('OC'),
    status: 'ABERTA / EM ANÁLISE',
    categoria: assunto.toUpperCase(),
    assunto: msg,
    colaborador,
    valor,
    data: nowStr()
  });

  document.getElementById('pendMsg').value = '';
  alert('Pendência enviada ao colaborador!');
  saveState();
});

// Resolver ou responder pendências
document.getElementById('listaPendenciasAdm').addEventListener('click', (e) => {
  const id = Number(e.target.dataset.id);
  if (!id) return;
  const p = state.pendencias.find(item => item.id === id);
  if (!p) return;

  if (e.target.classList.contains('btn-aprovar-pend')) {
    p.status = 'RESOLVIDA / APLICADA';
    alert(`Pendência ${p.codigo} aprovada e concluída!`);
    saveState();
  }
});

// Quitar Conta Cliente (Fiado)
document.getElementById('listaContaCliente').addEventListener('click', (e) => {
  const id = Number(e.target.dataset.id);
  if (!id) return;
  const item = state.contaCliente.find(c => c.id === id);
  if (item && !item.pago) {
    item.pago = true;
    state.movimentacoes.unshift({
      id: Date.now(),
      codigo: nextMovCode(),
      tipo: 'RECEBIMENTO CONTA CLIENTE',
      descricao: `Quitação fiado: ${item.cliente} (${item.descricao})`,
      cliente: item.cliente,
      barbeiro: state.operadorAtual,
      operador: state.operadorAtual,
      pagamento: 'Dinheiro',
      bruto: item.valor,
      taxa: 0,
      liquido: item.valor,
      data: nowStr()
    });
    alert('Pagamento registrado!');
    saveState();
  }
});

// ============================================================================
// PORTAL DA EQUIPE (AÇÕES DO OPERADOR)
// ============================================================================
document.getElementById('btnSalvarNotaEq').addEventListener('click', () => {
  const nota = document.getElementById('eqNota').value.trim();
  if (!nota) return alert('Digite uma anotação.');
  state.diarioEquipe.unshift({ operador: state.operadorAtual, nota, data: nowStr() });
  document.getElementById('eqNota').value = '';
  alert('Ponto/Anotação registrada no diário!');
  saveState();
});

document.getElementById('btnSolicitarRetiradaEq').addEventListener('click', () => {
  const motivo = document.getElementById('eqRetMotivo').value.trim();
  const valor = parseFloat(document.getElementById('eqRetValor').value) || 0;
  if (!motivo || valor <= 0) return alert('Informe o motivo e o valor solicitado.');

  state.pendencias.unshift({
    id: Date.now(),
    codigo: genCode('OC'),
    status: 'ABERTA / EM ANÁLISE',
    categoria: 'SOLICITAÇÃO DE RETIRADA DE CAIXA',
    assunto: `${motivo} (Solicitado ${fmtMoney(valor)})`,
    colaborador: state.operadorAtual,
    valor,
    data: nowStr()
  });

  document.getElementById('eqRetMotivo').value = '';
  document.getElementById('eqRetValor').value = '';
  alert('Solicitação de retirada enviada para aprovação do ADM!');
  saveState();
});

document.getElementById('btnLancarSinucaEq').addEventListener('click', () => {
  const qtd = parseInt(document.getElementById('eqQtdSinuca').value) || 1;
  const pgto = document.getElementById('eqPgtoSinuca').value;
  const total = Number((qtd * 1.98).toFixed(2));
  const cod = nextMovCode();

  state.movimentacoes.unshift({
    id: Date.now(),
    codigo: cod,
    tipo: 'VENDA SINUCA',
    descricao: `${qtd}x Ficha de Sinuca`,
    valorServico: 0,
    valorProduto: total,
    cliente: 'Cliente Sinuca',
    barbeiro: state.operadorAtual,
    operador: state.operadorAtual,
    pagamento: pgto,
    bruto: total,
    taxa: 0,
    liquido: total,
    data: nowStr()
  });

  alert(`${qtd} ficha(s) de sinuca lançada(s) (${fmtMoney(total)})!`);
  saveState();
});

// ============================================================================
// COMISSÕES QUINZENAIS E WHATSAPP
// ============================================================================
function calcularComissaoColaborador(nomeColab) {
  const colab = state.colaboradores.find(c => c.nome === nomeColab) || { comissao: 50 };
  const atendimentos = state.movimentacoes.filter(m => m.barbeiro === nomeColab && m.bruto > 0);
  const brutoServicos = atendimentos.reduce((s, m) => s + (m.valorServico || m.liquido || 0), 0);
  const comissaoServicos = Number((brutoServicos * (colab.comissao / 100)).toFixed(2));

  const vales = state.saidas
    .filter(s => s.colaborador === nomeColab && s.categoria.includes('Adiantamento'))
    .reduce((s, v) => s + v.valor, 0);

  const consumos = state.saidas
    .filter(s => s.colaborador === nomeColab && !s.categoria.includes('Adiantamento'))
    .reduce((s, v) => s + v.valor, 0);

  const liquidoReceber = Number((comissaoServicos - vales - consumos).toFixed(2));
  return { brutoServicos, comissaoServicos, vales, consumos, liquidoReceber, pct: colab.comissao };
}

document.getElementById('comisColaborador').addEventListener('change', renderAll);

document.getElementById('btnCopiarComissaoWpp').addEventListener('click', () => {
  const nome = document.getElementById('comisColaborador').value;
  const c = calcularComissaoColaborador(nome);
  const texto = `*IMPEDIDOS BARBEARIA - FECHAMENTO QUINZENAL*\nColaborador: ${nome}\nServiços Bruto: ${fmtMoney(c.brutoServicos)}\nComissão (${c.pct}%): ${fmtMoney(c.comissaoServicos)}\nAdiantamentos/Vales: -${fmtMoney(c.vales)}\nConsumos: -${fmtMoney(c.consumos)}\n*VALOR LÍQUIDO A RECEBER: ${fmtMoney(c.liquidoReceber)}*`;
  navigator.clipboard.writeText(texto);
  alert('Resumo copiado para colar no WhatsApp!');
});

// ============================================================================
// EXPORTAÇÃO JSON & CSV
// ============================================================================
document.getElementById('btnExportarJson').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `impedidos-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
});

document.getElementById('btnExportarCsv').addEventListener('click', () => {
  const linhas = ['Codigo;Data;Tipo;Descricao;Cliente;Profissional;Pagamento;Bruto;Taxa;Liquido'];
  state.movimentacoes.forEach(m => {
    linhas.push(`${m.codigo};${m.data};${m.tipo};${m.descricao};${m.cliente};${m.barbeiro};${m.pagamento};${m.bruto};${m.taxa};${m.liquido}`);
  });
  const blob = new Blob([linhas.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `relatorio-impedidos-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
});

document.getElementById('inputImportarJson').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const imported = JSON.parse(ev.target.result);
      if (imported && Array.isArray(imported.movimentacoes)) {
        state = imported;
        saveState();
        alert('Backup restaurado com sucesso!');
      } else {
        alert('Arquivo de backup inválido.');
      }
    } catch {
      alert('Erro ao ler arquivo JSON.');
    }
  };
  reader.readAsText(file);
});

// ============================================================================
// RENDERIZAÇÃO GERAL DA INTERFACE
// ============================================================================
function renderAll() {
  // Status Topo
  const stPill = document.getElementById('topStatusLoja');
  stPill.textContent = state.lojaAberta ? 'LOJA ABERTA' : 'LOJA FECHADA';
  stPill.className = state.lojaAberta ? 'status-pill' : 'status-pill fechado';
  document.getElementById('topResponsavel').textContent = `OPERADOR: ${state.operadorAtual.toUpperCase()}`;

  const pendAbertas = state.pendencias.filter(p => !p.status.includes('RESOLVIDA'));
  document.getElementById('topQtdPendencias').textContent = pendAbertas.length;

  // Preencher Selects
  const colabOpts = state.colaboradores.map(c => `<option value="${c.nome}">${c.nome}</option>`).join('');
  ['cxOperador', 'saidaColaborador', 'cmdBarbeiro', 'comisColaborador', 'pendColab'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      const prev = el.value;
      el.innerHTML = colabOpts;
      if (prev && state.colaboradores.some(c => c.nome === prev)) el.value = prev;
    }
  });

  const srvEl = document.getElementById('cmdServico');
  if (srvEl) {
    const prev = srvEl.value;
    srvEl.innerHTML = state.servicos.map(s => `<option value="${s.id}">${s.nome} - ${fmtMoney(s.valor)}</option>`).join('');
    if (prev) srvEl.value = prev;
  }

  const prodEl = document.getElementById('cmdProduto');
  if (prodEl) {
    const prev = prodEl.value;
    prodEl.innerHTML = state.produtos.map(p => `<option value="${p.id}">${p.nome} ${p.venda > 0 ? '(' + fmtMoney(p.venda) + ')' : ''}</option>`).join('');
    if (prev) prodEl.value = prev;
  }

  // KPIs Visão Geral
  const entradas = state.movimentacoes.filter(m => m.bruto > 0 && !m.tipo.includes('ABRIR'));
  const totalVendas = entradas.reduce((s, m) => s + m.bruto, 0);
  const totalServicos = entradas.reduce((s, m) => s + (m.valorServico || 0), 0);
  const totalProdutos = entradas.reduce((s, m) => s + (m.valorProduto || 0), 0);
  const totalRetiradas = state.saidas.reduce((s, x) => s + x.valor, 0);

  const entradasDinheiro = entradas.filter(m => m.pagamento === 'Dinheiro').reduce((s, m) => s + m.liquido, 0);
  const saldoGaveta = (state.lojaAberta ? state.fundoTroco : 0) + entradasDinheiro - totalRetiradas;
  const saldoPix = entradas.filter(m => m.pagamento.includes('Pix')).reduce((s, m) => s + m.liquido, 0);
  const saldoTon = entradas.filter(m => m.pagamento.includes('Ton')).reduce((s, m) => s + m.liquido, 0);
  const saldoMp = entradas.filter(m => m.pagamento.includes('MP')).reduce((s, m) => s + m.liquido, 0);

  document.getElementById('admVendasTotal').textContent = fmtMoney(totalVendas);
  document.getElementById('admServicosTotal').textContent = fmtMoney(totalServicos);
  document.getElementById('admProdutosTotal').textContent = fmtMoney(totalProdutos);
  document.getElementById('admRetiradasTotal').textContent = fmtMoney(totalRetiradas);

  document.getElementById('saldoGaveta').textContent = fmtMoney(saldoGaveta);
  document.getElementById('saldoPix').textContent = fmtMoney(saldoPix);
  document.getElementById('saldoTon').textContent = fmtMoney(saldoTon);
  document.getElementById('saldoMp').textContent = fmtMoney(saldoMp);

  // Lista Movimentações
  document.getElementById('listaMovimentacoes').innerHTML = state.movimentacoes.slice(0, 25).map(m => `
    <div class="mov-item">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>${m.codigo} · ${m.tipo}</strong>
        <span class="badge ${m.liquido >= 0 ? 'badge-green' : 'badge-amber'}">${fmtMoney(m.liquido)}</span>
      </div>
      <div>${m.descricao}</div>
      <div style="color:var(--text-muted); font-size:0.74rem;">
        ${m.data} · Cliente: ${m.cliente} · Profissional: ${m.barbeiro} · Pgto: ${m.pagamento} (Bruto: ${fmtMoney(m.bruto)} | Taxa: -${fmtMoney(m.taxa)})
      </div>
    </div>
  `).join('') || '<div class="card-sub">Nenhuma movimentação registrada ainda.</div>';

  // Estoque & Conferência
  const prodsReais = state.produtos.filter(p => p.id > 2);
  document.getElementById('gridConferenciaEstoque').innerHTML = prodsReais.map(p => `
    <div class="field">
      <label>${p.nome} (Sistema: ${p.qtd})</label>
      <input type="number" class="conf-prod-input" data-id="${p.id}" value="${p.qtd}" />
    </div>
  `).join('');

  document.getElementById('tabelaEstoque').innerHTML = prodsReais.map(p => `
    <tr>
      <td>${p.nome}</td>
      <td>${fmtMoney(p.custo)}</td>
      <td>${fmtMoney(p.venda)}</td>
      <td><strong>${p.qtd} un.</strong></td>
      <td>${p.min} un.</td>
      <td>${p.qtd <= p.min ? '<span class="badge badge-amber">REPOR</span>' : '<span class="badge badge-green">OK</span>'}</td>
    </tr>
  `).join('');

  const valEstoque = prodsReais.reduce((s, p) => s + (p.custo * p.qtd), 0);
  const valReposicao = prodsReais.reduce((s, p) => s + (p.qtd < p.min ? (p.min - p.qtd) * p.custo : 0), 0);
  document.getElementById('estValorTotal').textContent = fmtMoney(valEstoque);
  document.getElementById('estReposicao').textContent = fmtMoney(valReposicao);

  // Comissões
  const colabSel = document.getElementById('comisColaborador').value || state.colaboradores[0]?.nome;
  if (colabSel) {
    const c = calcularComissaoColaborador(colabSel);
    document.getElementById('resumoComissaoCards').innerHTML = `
      <div class="kpi-box"><small>Valor Líquido Final a Receber</small><div class="val blue">${fmtMoney(c.liquidoReceber)}</div></div>
      <div class="kpi-box"><small>Serviços (${c.pct}% de ${fmtMoney(c.brutoServicos)})</small><div class="val">${fmtMoney(c.comissaoServicos)}</div></div>
      <div class="kpi-box"><small>Adiantamentos / Vales</small><div class="val red">-${fmtMoney(c.vales)}</div></div>
      <div class="kpi-box"><small>Consumos / Outros</small><div class="val red">-${fmtMoney(c.consumos)}</div></div>
    `;
    document.getElementById('resumoFinanceiroEquipe').innerHTML = `
      <div><strong>Comissão Acumulada (${colabSel}):</strong> ${fmtMoney(c.liquidoReceber)}</div>
    `;
  }

  // DRE & Reservas
  document.getElementById('gridDreReservas').innerHTML = `
    <div class="kpi-box"><small>Entradas Recebidas</small><div class="val">${fmtMoney(totalVendas)}</div></div>
    <div class="kpi-box"><small>Saídas Pagas</small><div class="val red">${fmtMoney(totalRetiradas)}</div></div>
    <div class="kpi-box"><small>Caixa Reposição Estoque</small><div class="val blue">${fmtMoney(state.reservas.reposicaoEstoque)}</div></div>
    <div class="kpi-box"><small>Fundo Investimento & Consertos (5%)</small><div class="val blue">${fmtMoney(state.reservas.fundoInvestimento)}</div></div>
  `;

  // Pendências ADM & Equipe
  const pendHtml = state.pendencias.map(p => `
    <div class="mov-item">
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
        <strong>${p.codigo} · ${p.data} · ${p.colaborador}</strong>
        <span class="badge ${p.status.includes('RESOLVIDA') ? 'badge-green' : 'badge-amber'}">${p.status}</span>
      </div>
      <div><span class="badge badge-purple">${p.categoria}</span></div>
      <div>${p.assunto}</div>
      ${!p.status.includes('RESOLVIDA') ? `<div><button type="button" class="btn-sm btn-aprovar-pend" data-id="${p.id}">APROVAR E APLICAR NO SISTEMA</button></div>` : ''}
    </div>
  `).join('') || '<div class="card-sub">Nenhuma pendência registrada.</div>';

  document.getElementById('listaPendenciasAdm').innerHTML = pendHtml;
  document.getElementById('listaPendenciasEquipe').innerHTML = pendHtml;

  // Conta Cliente
  document.getElementById('listaContaCliente').innerHTML = state.contaCliente.map(c => `
    <div class="mov-item">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <strong>${c.cliente} · ${c.descricao}</strong>
        <span class="badge ${c.pago ? 'badge-green' : 'badge-amber'}">${c.pago ? 'PAGO' : fmtMoney(c.valor)}</span>
      </div>
      <div style="font-size:0.74rem; color:var(--text-muted);">${c.data} · ${c.codigo}</div>
      ${!c.pago ? `<div><button type="button" class="btn-sm" data-id="${c.id}">DAR BAIXA / RECEBER</button></div>` : ''}
    </div>
  `).join('') || '<div class="card-sub">Nenhum saldo em aberto na Conta Cliente.</div>';
}

// Inicialização
renderAll();
atualizarValorComandaPreview();
