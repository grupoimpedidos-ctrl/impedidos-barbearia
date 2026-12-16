// ============================================================================
// IMPEDIDOS BARBEARIA - SISTEMA COMPLETO DE GESTÃO & OPERAÇÃO (app.js)
// Versão Blindada com Auto-Recuperação e Adaptador Retrocompatível
// ============================================================================

// Limpa qualquer Service Worker antigo travado em cache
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
// HELPERS DE SEGURANÇA (EVITAM QUE QUALQUER ELEMENTO AUSENTE TRAVE O SITE)
// ============================================================================
function $(id) {
  return document.getElementById(id);
}

function bindEvent(id, event, handler) {
  const el = $(id);
  if (el) {
    el.addEventListener(event, handler);
  } else {
    console.warn(`[Aviso] Elemento #${id} não encontrado no HTML.`);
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
    console.error('Erro ao carregar localStorage, restaurando padrão:', err);
    return sanitizeState(null);
  }
}

let state = loadInitialState();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Erro ao salvar no localStorage:', err);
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
  state.seqMov = (state.seqMov || 1135) + 1;
  return `#MOV-${state.seqMov}`;
}

function genCode(prefix) {
  return `${prefix}-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
}

// ============================================================================
// ADAPTADOR RETROCOMPATÍVEL PARA BACKUPS ANTIGOS (JSON)
// ============================================================================
function converterBackupAntigoParaNovo(oldData) {
  const novoState = sanitizeState(null);
  let seq = 1135;

  // 1. Colaboradores / Barbeiros
  if (Array.isArray(oldData.barbeiros) && oldData.barbeiros.length > 0) {
    const mapeados = oldData.barbeiros.map((b, idx) => ({
      id: b.id || Date.now() + idx,
      nome: b.nome || b.name || `Barbeiro ${idx + 1}`,
      cargo: b.cargo || b.role || 'Barbeiro',
      comissao: Number(b.comissaoServico ?? b.comissao ?? 50)
    }));
    const nomesNovos = new Set(mapeados.map(m => m.nome.toLowerCase()));
    const restantes = novoState.colaboradores.filter(c => !nomesNovos.has(c.nome.toLowerCase()));
    novoState.colaboradores = [...mapeados, ...restantes];
  }

  // 2. Serviços
  if (Array.isArray(oldData.servicos) && oldData.servicos.length > 0) {
    novoState.servicos = oldData.servicos.map((s, idx) => ({
      id: Number(s.id) || (idx + 1),
      nome: s.nome || s.descricao || `Serviço ${idx + 1}`,
      valor: Number(s.preco ?? s.valor ?? s.price ?? 0)
    }));
  }

  // 3. Produtos (preserva IDs 1 e 2 reservados para 'Nenhum Produto' e 'Ficha de Sinuca')
  if (Array.isArray(oldData.produtos) && oldData.produtos.length > 0) {
    const baseProdutos = [
      { id: 1, nome: 'Nenhum Produto', custo: 0, venda: 0, qtd: 999, min: 0 },
      { id: 2, nome: 'Ficha de Sinuca', custo: 0, venda: 1.98, qtd: 999, min: 0 }
    ];
    const prodsConvertidos = oldData.produtos
      .filter(p => {
        const n = (p.nome || '').toLowerCase();
        return !n.includes('nenhum produto') && !n.includes('ficha de sinuca');
      })
      .map((p, idx) => ({
        id: idx + 3,
        nome: p.nome || `Produto ${idx + 1}`,
        custo: Number(p.custo ?? p.precoCusto ?? 0),
        venda: Number(p.venda ?? p.precoVenda ?? p.preco ?? 0),
        qtd: Number(p.estoque ?? p.qtd ?? p.quantidade ?? 0),
        min: Number(p.estoqueMinimo ?? p.min ?? 2)
      }));
    novoState.produtos = [...baseProdutos, ...prodsConvertidos];
  }

  // 4. Turnos / Movimentações antigas
  if (Array.isArray(oldData.turnos)) {
    oldData.turnos.forEach((t, tIdx) => {
      const operador = t.operador || t.barbeiro || novoState.operadorAtual;
      const dataAbertura = t.abertura || t.dataAbertura || t.data || nowStr();
      const fundo = Number(t.fundoTroco ?? t.trocoInicial ?? 0);

      seq++;
      novoState.movimentacoes.push({
        id: Date.now() + tIdx * 100,
        codigo: `#MOV-${seq}`,
        tipo: 'ABRIR LOJA',
        descricao: `Turno importado · Fundo de Troco ${fmtMoney(fundo)}`,
        cliente: '-',
        barbeiro: operador,
        operador,
        pagamento: 'Dinheiro',
        bruto: fundo,
        taxa: 0,
        liquido: fundo,
        data: dataAbertura
      });

      const listaItens = t.atendimentos || t.movimentacoes || t.vendas || [];
      if (Array.isArray(listaItens)) {
        listaItens.forEach((it, iIdx) => {
          seq++;
          const bruto = Number(it.valor ?? it.bruto ?? it.total ?? 0);
          const taxa = Number(it.taxa ?? 0);
          const liquido = Number(it.liquido ?? (bruto - taxa));
          novoState.movimentacoes.push({
            id: Date.now() + tIdx * 100 + iIdx + 1,
            codigo: `#MOV-${seq}`,
            tipo: it.tipo || 'ATENDIMENTO',
            descricao: it.descricao || it.servico || it.produto || 'Registro importado',
            valorServico: Number(it.valorServico ?? (it.produto ? 0 : bruto)),
            valorProduto: Number(it.valorProduto ?? (it.produto ? bruto : 0)),
            cliente: it.cliente || 'Cliente Balcão',
            barbeiro: it.barbeiro || operador,
            operador,
            pagamento: it.pagamento || it.formaPagamento || 'Dinheiro',
            bruto,
            taxa,
            liquido,
            data: it.data || dataAbertura
          });
        });
      }

      const listaSaidas = t.saidas || t.retiradas || t.sangrias || [];
      if (Array.isArray(listaSaidas)) {
        listaSaidas.forEach((s, sIdx) => {
          seq++;
          const val = Number(s.valor ?? 0);
          novoState.saidas.push({
            id: Date.now() + tIdx * 200 + sIdx + 1,
            codigo: `#MOV-${seq}`,
            categoria: s.categoria || 'Retirada / Sangria',
            colaborador: s.colaborador || s.barbeiro || operador,
            desc: s.descricao || s.desc || 'Saída importada',
            valor: val,
            operador,
            data: s.data || dataAbertura
          });
        });
      }
    });
  }

  // 5. Auditorias -> Pendências
  if (Array.isArray(oldData.auditorias)) {
    oldData.auditorias.forEach((aud, idx) => {
      novoState.pendencias.push({
        id: Date.now() + 9000 + idx,
        codigo: genCode('OC'),
        status: aud.resolvido ? 'RESOLVIDA / APLICADA' : 'ABERTA / EM ANÁLISE',
        categoria: 'AUDITORIA IMPORTADA',
        assunto: aud.descricao || aud.observacao || aud.resumo || 'Divergência registrada em auditoria anterior',
        colaborador: aud.operador || aud.barbeiro || novoState.operadorAtual,
        valor: Number(aud.diferenca ?? aud.valor ?? 0),
        data: aud.data || nowStr()
      });
    });
  }

  novoState.seqMov = seq;
  return sanitizeState(novoState);
}

// ============================================================================
// CÁLCULOS AUXILIARES
// ============================================================================
function atualizarValorComandaPreview() {
  const srvEl = $('cmdServico');
  const prodEl = $('cmdProduto');
  const valCmdEl = $('cmdValorComanda');
  const valPagoEl = $('cmdValorPago');
  if (!srvEl || !prodEl || !valCmdEl || !valPagoEl) return;

  const srvId = Number(srvEl.value);
  const prodId = Number(prodEl.value);
  const srv = state.servicos.find(s => s.id === srvId);
  const prod = state.produtos.find(p => p.id === prodId);
  const total = (srv ? Number(srv.valor) : 0) + (prod ? Number(prod.venda) : 0);
  valCmdEl.value = total.toFixed(2);
  valPagoEl.value = total.toFixed(2);
}

function calcularComissaoColaborador(nomeColab) {
  const colab = state.colaboradores.find(c => c.nome === nomeColab) || { comissao: 50 };
  const atendimentos = state.movimentacoes.filter(m => m.barbeiro === nomeColab && Number(m.bruto) > 0);
  const brutoServicos = atendimentos.reduce((s, m) => s + Number(m.valorServico ?? m.liquido ?? 0), 0);
  const comissaoServicos = Number((brutoServicos * (Number(colab.comissao) / 100)).toFixed(2));

  const vales = state.saidas
    .filter(s => s.colaborador === nomeColab && String(s.categoria || '').includes('Adiantamento'))
    .reduce((s, v) => s + Number(v.valor || 0), 0);

  const consumos = state.saidas
    .filter(s => s.colaborador === nomeColab && !String(s.categoria || '').includes('Adiantamento'))
    .reduce((s, v) => s + Number(v.valor || 0), 0);

  const liquidoReceber = Number((comissaoServicos - vales - consumos).toFixed(2));
  return { brutoServicos, comissaoServicos, vales, consumos, liquidoReceber, pct: colab.comissao };
}

function switchAdmView(viewId) {
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.menu-item').forEach(btn => btn.classList.remove('active'));
  const target = $(viewId);
  if (target) target.classList.add('active');
  const btn = document.querySelector(`.menu-item[data-view="${viewId}"]`);
  if (btn) btn.classList.add('active');
}

// ============================================================================
// RENDERIZAÇÃO GERAL DA INTERFACE
// ============================================================================
function renderAll() {
  try {
    // Status Topo
    const stPill = $('topStatusLoja');
    if (stPill) {
      stPill.textContent = state.lojaAberta ? 'LOJA ABERTA' : 'LOJA FECHADA';
      stPill.className = state.lojaAberta ? 'status-pill' : 'status-pill fechado';
    }
    setText('topResponsavel', `OPERADOR: ${String(state.operadorAtual || '').toUpperCase()}`);

    const pendAbertas = state.pendencias.filter(p => !String(p.status || '').includes('RESOLVIDA'));
    setText('topQtdPendencias', String(pendAbertas.length));

    // Preencher Selects
    const colabOpts = state.colaboradores.map(c => `<option value="${c.nome}">${c.nome}</option>`).join('');
    ['cxOperador', 'saidaColaborador', 'cmdBarbeiro', 'comisColaborador', 'pendColab'].forEach(id => {
      const el = $(id);
      if (el) {
        const prev = el.value;
        el.innerHTML = colabOpts;
        if (prev && state.colaboradores.some(c => c.nome === prev)) el.value = prev;
      }
    });

    const srvEl = $('cmdServico');
    if (srvEl) {
      const prev = srvEl.value;
      srvEl.innerHTML = state.servicos.map(s => `<option value="${s.id}">${s.nome} - ${fmtMoney(s.valor)}</option>`).join('');
      if (prev) srvEl.value = prev;
    }

    const prodEl = $('cmdProduto');
    if (prodEl) {
      const prev = prodEl.value;
      prodEl.innerHTML = state.produtos.map(p => `<option value="${p.id}">${p.nome} ${Number(p.venda) > 0 ? '(' + fmtMoney(p.venda) + ')' : ''}</option>`).join('');
      if (prev) prodEl.value = prev;
    }

    // KPIs Visão Geral
    const entradas = state.movimentacoes.filter(m => Number(m.bruto) > 0 && !String(m.tipo || '').includes('ABRIR'));
    const totalVendas = entradas.reduce((s, m) => s + Number(m.bruto || 0), 0);
    const totalServicos = entradas.reduce((s, m) => s + Number(m.valorServico || 0), 0);
    const totalProdutos = entradas.reduce((s, m) => s + Number(m.valorProduto || 0), 0);
    const totalRetiradas = state.saidas.reduce((s, x) => s + Number(x.valor || 0), 0);

    const entradasDinheiro = entradas
      .filter(m => String(m.pagamento || '') === 'Dinheiro')
      .reduce((s, m) => s + Number(m.liquido || 0), 0);

    const saldoGaveta = (state.lojaAberta ? Number(state.fundoTroco || 0) : 0) + entradasDinheiro - totalRetiradas;
    const saldoPix = entradas.filter(m => String(m.pagamento || '').includes('Pix')).reduce((s, m) => s + Number(m.liquido || 0), 0);
    const saldoTon = entradas.filter(m => String(m.pagamento || '').includes('Ton')).reduce((s, m) => s + Number(m.liquido || 0), 0);
    const saldoMp = entradas.filter(m => String(m.pagamento || '').includes('MP')).reduce((s, m) => s + Number(m.liquido || 0), 0);

    setText('admVendasTotal', fmtMoney(totalVendas));
    setText('admServicosTotal', fmtMoney(totalServicos));
    setText('admProdutosTotal', fmtMoney(totalProdutos));
    setText('admRetiradasTotal', fmtMoney(totalRetiradas));

    setText('saldoGaveta', fmtMoney(saldoGaveta));
    setText('saldoPix', fmtMoney(saldoPix));
    setText('saldoTon', fmtMoney(saldoTon));
    setText('saldoMp', fmtMoney(saldoMp));

    // Lista Movimentações
    setHtml('listaMovimentacoes', state.movimentacoes.slice(0, 25).map(m => `
      <div class="mov-item">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${m.codigo || ''} · ${m.tipo || ''}</strong>
          <span class="badge ${Number(m.liquido) >= 0 ? 'badge-green' : 'badge-amber'}">${fmtMoney(m.liquido)}</span>
        </div>
        <div>${m.descricao || ''}</div>
        <div style="color:var(--text-muted); font-size:0.74rem;">
          ${m.data || ''} · Cliente: ${m.cliente || '-'} · Profissional: ${m.barbeiro || '-'} · Pgto: ${m.pagamento || '-'} (Bruto: ${fmtMoney(m.bruto)} | Taxa: -${fmtMoney(m.taxa)})
        </div>
      </div>
    `).join('') || '<div class="card-sub">Nenhuma movimentação registrada ainda.</div>');

    // Estoque & Conferência
    const prodsReais = state.produtos.filter(p => Number(p.id) > 2);
    setHtml('gridConferenciaEstoque', prodsReais.map(p => `
      <div class="field">
        <label>${p.nome} (Sistema: ${p.qtd})</label>
        <input type="number" class="conf-prod-input" data-id="${p.id}" value="${p.qtd}" />
      </div>
    `).join(''));

    setHtml('tabelaEstoque', prodsReais.map(p => `
      <tr>
        <td>${p.nome}</td>
        <td>${fmtMoney(p.custo)}</td>
        <td>${fmtMoney(p.venda)}</td>
        <td><strong>${p.qtd} un.</strong></td>
        <td>${p.min} un.</td>
        <td>${Number(p.qtd) <= Number(p.min) ? '<span class="badge badge-amber">REPOR</span>' : '<span class="badge badge-green">OK</span>'}</td>
      </tr>
    `).join(''));

    const valEstoque = prodsReais.reduce((s, p) => s + (Number(p.custo || 0) * Number(p.qtd || 0)), 0);
    const valReposicao = prodsReais.reduce((s, p) => s + (Number(p.qtd) < Number(p.min) ? (Number(p.min) - Number(p.qtd)) * Number(p.custo || 0) : 0), 0);
    setText('estValorTotal', fmtMoney(valEstoque));
    setText('estReposicao', fmtMoney(valReposicao));

    // Comissões
    const camisEl = $('comisColaborador');
    const colabSel = (camisEl && camisEl.value) || state.colaboradores[0]?.nome;
    if (colabSel) {
      const c = calcularComissaoColaborador(colabSel);
      setHtml('resumoComissaoCards', `
        <div class="kpi-box"><small>Valor Líquido Final a Receber</small><div class="val blue">${fmtMoney(c.liquidoReceber)}</div></div>
        <div class="kpi-box"><small>Serviços (${c.pct}% de ${fmtMoney(c.brutoServicos)})</small><div class="val">${fmtMoney(c.comissaoServicos)}</div></div>
        <div class="kpi-box"><small>Adiantamentos / Vales</small><div class="val red">-${fmtMoney(c.vales)}</div></div>
        <div class="kpi-box"><small>Consumos / Outros</small><div class="val red">-${fmtMoney(c.consumos)}</div></div>
      `);
      setHtml('resumoFinanceiroEquipe', `
        <div><strong>Comissão Acumulada (${colabSel}):</strong> ${fmtMoney(c.liquidoReceber)}</div>
      `);
    }

    // DRE & Reservas
    setHtml('gridDreReservas', `
      <div class="kpi-box"><small>Entradas Recebidas</small><div class="val">${fmtMoney(totalVendas)}</div></div>
      <div class="kpi-box"><small>Saídas Pagas</small><div class="val red">${fmtMoney(totalRetiradas)}</div></div>
      <div class="kpi-box"><small>Caixa Reposição Estoque</small><div class="val blue">${fmtMoney(state.reservas.reposicaoEstoque)}</div></div>
      <div class="kpi-box"><small>Fundo Investimento & Consertos (5%)</small><div class="val blue">${fmtMoney(state.reservas.fundoInvestimento)}</div></div>
    `);

    // Pendências ADM & Equipe
    const pendHtml = state.pendencias.map(p => `
      <div class="mov-item">
        <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:6px;">
          <strong>${p.codigo || ''} · ${p.data || ''} · ${p.colaborador || ''}</strong>
          <span class="badge ${String(p.status || '').includes('RESOLVIDA') ? 'badge-green' : 'badge-amber'}">${p.status || 'ABERTA'}</span>
        </div>
        <div><span class="badge badge-purple">${p.categoria || ''}</span></div>
        <div>${p.assunto || ''}</div>
        ${!String(p.status || '').includes('RESOLVIDA') ? `<div><button type="button" class="btn-sm btn-aprovar-pend" data-id="${p.id}">APROVAR E APLICAR NO SISTEMA</button></div>` : ''}
      </div>
    `).join('') || '<div class="card-sub">Nenhuma pendência registrada.</div>';

    setHtml('listaPendenciasAdm', pendHtml);
    setHtml('listaPendenciasEquipe', pendHtml);

    // Conta Cliente
    setHtml('listaContaCliente', state.contaCliente.map(c => `
      <div class="mov-item">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <strong>${c.cliente || ''} · ${c.descricao || ''}</strong>
          <span class="badge ${c.pago ? 'badge-green' : 'badge-amber'}">${c.pago ? 'PAGO' : fmtMoney(c.valor)}</span>
        </div>
        <div style="font-size:0.74rem; color:var(--text-muted);">${c.data || ''} · ${c.codigo || ''}</div>
        ${!c.pago ? `<div><button type="button" class="btn-sm" data-id="${c.id}">DAR BAIXA / RECEBER</button></div>` : ''}
      </div>
    `).join('') || '<div class="card-sub">Nenhum saldo em aberto na Conta Cliente.</div>');
  } catch (err) {
    console.error('Erro durante renderAll():', err);
  }
}

// ============================================================================
// REGISTRO SEGURO DE TODOS OS EVENTOS DA INTERFACE
// ============================================================================
function initApp() {
  // Navegação, Tema e Perfis
  bindEvent('btnTema', 'click', (e) => {
    document.body.classList.toggle('light-theme');
    e.target.textContent = document.body.classList.contains('light-theme') ? 'TEMA ESCURO' : 'TEMA CLARO';
  });

  bindEvent('btnToggleMenu', 'click', () => {
    const menu = $('painelMenuAdm');
    if (menu) menu.classList.toggle('hidden');
  });

  bindEvent('btnAlternarPerfil', 'click', (e) => {
    const adm = $('modoAdm');
    const eq = $('modoEquipe');
    if (!adm || !eq) return;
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

  document.querySelectorAll('.menu-item').forEach(btn => {
    btn.addEventListener('click', () => switchAdmView(btn.dataset.view));
  });

  bindEvent('btnAtalhoComanda', 'click', () => switchAdmView('view-atendimentos'));
  bindEvent('btnAtalhoCaixa', 'click', () => switchAdmView('view-caixa'));
  bindEvent('btnTopPendencias', 'click', () => switchAdmView('view-ocorrencias'));

  document.querySelectorAll('.accordion-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const body = $(btn.dataset.acc);
      if (body) body.classList.toggle('open');
    });
  });

  // Caixa: Abrir, Passar, Fechar e Conferência
  bindEvent('btnAbrirLoja', 'click', () => {
    if (state.lojaAberta) return alert('A loja já está com turno aberto.');
    const op = $('cxOperador')?.value || state.operadorAtual;
    const troco = parseFloat($('cxTroco')?.value) || 0;
    const sinuca = parseInt($('cxSinucaIni')?.value) || 0;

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

  bindEvent('btnPassarCaixa', 'click', () => {
    if (!state.lojaAberta) return alert('Abra o caixa antes de trocar o responsável.');
    const novoOp = $('cxOperador')?.value || state.operadorAtual;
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

  bindEvent('btnFecharLoja', 'click', () => {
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

  bindEvent('btnSalvarConferencia', 'click', () => {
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

  // Saídas e Retiradas
  bindEvent('btnLancarSaida', 'click', () => {
    const categoria = $('saidaCategoria')?.value || 'Retirada';
    const colaborador = $('saidaColaborador')?.value || state.operadorAtual;
    const desc = $('saidaDesc')?.value.trim() || '';
    const valor = parseFloat($('saidaValor')?.value) || 0;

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

    if ($('saidaDesc')) $('saidaDesc').value = '';
    if ($('saidaValor')) $('saidaValor').value = '';
    alert('Saída lançada no caixa!');
    saveState();
  });

  // Atendimentos e Comandas
  bindEvent('cmdServico', 'change', atualizarValorComandaPreview);
  bindEvent('cmdProduto', 'change', atualizarValorComandaPreview);

  bindEvent('btnConfirmarComanda', 'click', () => {
    const cliente = $('cmdCliente')?.value.trim() || 'Cliente Balcão';
    const barbeiro = $('cmdBarbeiro')?.value || state.operadorAtual;
    const srvId = Number($('cmdServico')?.value);
    const prodId = Number($('cmdProduto')?.value);
    const pgtoSel = $('cmdPagamento');
    const pagamento = pgtoSel ? pgtoSel.value : 'Dinheiro';
    const taxaPct = pgtoSel && pgtoSel.selectedIndex >= 0
      ? (parseFloat(pgtoSel.options[pgtoSel.selectedIndex].dataset.taxa) || 0)
      : 0;

    const valorComanda = parseFloat($('cmdValorComanda')?.value) || 0;
    const valorPago = parseFloat($('cmdValorPago')?.value) || valorComanda;

    if (valorComanda <= 0) return alert('Selecione um serviço ou produto com valor maior que zero.');

    const srv = state.servicos.find(s => s.id === srvId);
    const prod = state.produtos.find(p => p.id === prodId);

    if (prod && prod.id > 1 && prod.qtd < 900) {
      prod.qtd = Math.max(0, prod.qtd - 1);
    }

    const taxaValor = Number((valorComanda * (taxaPct / 100)).toFixed(2));
    const liquido = Number((valorComanda - taxaValor).toFixed(2));
    const cod = nextMovCode();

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

    if ($('cmdCliente')) $('cmdCliente').value = '';
    alert(`Registro ${cod} confirmado com sucesso!`);
    saveState();
  });

  // Estoque e Cadastros
  bindEvent('btnAddProduto', 'click', () => {
    const nome = $('prodNome')?.value.trim() || '';
    const custo = parseFloat($('prodCusto')?.value) || 0;
    const venda = parseFloat($('prodVenda')?.value) || 0;
    const qtd = parseInt($('prodQtd')?.value) || 0;
    const min = parseInt($('prodMin')?.value) || 0;

    if (!nome || venda <= 0) return alert('Preencha o nome e o preço de venda do produto.');
    state.produtos.push({ id: Date.now(), nome, custo, venda, qtd, min });
    state.reservas.reposicaoEstoque += Number((custo * qtd).toFixed(2));

    if ($('prodNome')) $('prodNome').value = '';
    alert('Produto salvo no estoque!');
    saveState();
  });

  bindEvent('btnSalvarColab', 'click', () => {
    const nome = $('cadColabNome')?.value.trim() || '';
    const cargo = $('cadColabCargo')?.value.trim() || 'Barbeiro';
    const comissao = parseFloat($('cadColabComis')?.value) || 50;
    if (!nome) return alert('Informe o nome do colaborador.');
    state.colaboradores.push({ id: Date.now(), nome, cargo, comissao });
    if ($('cadColabNome')) $('cadColabNome').value = '';
    alert('Colaborador cadastrado!');
    saveState();
  });

  bindEvent('btnSalvarSrv', 'click', () => {
    const nome = $('cadSrvNome')?.value.trim() || '';
    const valor = parseFloat($('cadSrvValor')?.value) || 0;
    if (!nome || valor <= 0) return alert('Informe o nome e o valor do serviço.');
    state.servicos.push({ id: Date.now(), nome, valor });
    if ($('cadSrvNome')) $('cadSrvNome').value = '';
    if ($('cadSrvValor')) $('cadSrvValor').value = '';
    alert('Serviço cadastrado!');
    saveState();
  });

  bindEvent('btnCriarPendencia', 'click', () => {
    const colaborador = $('pendColab')?.value || state.operadorAtual;
    const assunto = $('pendAssunto')?.value || 'OCORRÊNCIA';
    const valor = parseFloat($('pendValor')?.value) || 0;
    const msg = $('pendMsg')?.value.trim() || '';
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

    if ($('pendMsg')) $('pendMsg').value = '';
    alert('Pendência enviada ao colaborador!');
    saveState();
  });

  bindEvent('listaPendenciasAdm', 'click', (e) => {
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

  bindEvent('listaContaCliente', 'click', (e) => {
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

  // Portal da Equipe
  bindEvent('btnSalvarNotaEq', 'click', () => {
    const nota = $('eqNota')?.value.trim() || '';
    if (!nota) return alert('Digite uma anotação.');
    state.diarioEquipe.unshift({ operador: state.operadorAtual, nota, data: nowStr() });
    if ($('eqNota')) $('eqNota').value = '';
    alert('Ponto/Anotação registrada no diário!');
    saveState();
  });

  bindEvent('btnSolicitarRetiradaEq', 'click', () => {
    const motivo = $('eqRetMotivo')?.value.trim() || '';
    const valor = parseFloat($('eqRetValor')?.value) || 0;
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

    if ($('eqRetMotivo')) $('eqRetMotivo').value = '';
    if ($('eqRetValor')) $('eqRetValor').value = '';
    alert('Solicitação de retirada enviada para aprovação do ADM!');
    saveState();
  });

  bindEvent('btnLancarSinucaEq', 'click', () => {
    const qtd = parseInt($('eqQtdSinuca')?.value) || 1;
    const pgto = $('eqPgtoSinuca')?.value || 'Dinheiro';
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

  // Comissões e WhatsApp
  bindEvent('comisColaborador', 'change', renderAll);

  bindEvent('btnCopiarComissaoWpp', 'click', () => {
    const nome = $('comisColaborador')?.value || state.colaboradores[0]?.nome || '';
    const c = calcularComissaoColaborador(nome);
    const texto = `*IMPEDIDOS BARBEARIA - FECHAMENTO QUINZENAL*\nColaborador: ${nome}\nServiços Bruto: ${fmtMoney(c.brutoServicos)}\nComissão (${c.pct}%): ${fmtMoney(c.comissaoServicos)}\nAdiantamentos/Vales: -${fmtMoney(c.vales)}\nConsumos: -${fmtMoney(c.consumos)}\n*VALOR LÍQUIDO A RECEBER: ${fmtMoney(c.liquidoReceber)}*`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(texto);
    }
    alert('Resumo copiado para colar no WhatsApp!');
  });

  // Exportação e Importação JSON / CSV
  bindEvent('btnExportarJson', 'click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `impedidos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  });

  bindEvent('btnExportarCsv', 'click', () => {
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

  bindEvent('inputImportarJson', 'change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (!imported || typeof imported !== 'object') {
          alert('Arquivo de backup inválido.');
          return;
        }

        if (Array.isArray(imported.movimentacoes)) {
          state = sanitizeState(imported);
          saveState();
          alert('Backup restaurado com sucesso!');
        } else if (
          Array.isArray(imported.turnos) ||
          Array.isArray(imported.barbeiros) ||
          Array.isArray(imported.servicos) ||
          Array.isArray(imported.produtos) ||
          Array.isArray(imported.auditorias)
        ) {
          state = converterBackupAntigoParaNovo(imported);
          saveState();
          alert('Backup antigo convertido e restaurado com sucesso!');
        } else {
          alert('Formato de backup não reconhecido.');
        }
      } catch (err) {
        console.error(err);
        alert('Erro ao ler arquivo JSON.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  });

  // Renderização Inicial
  renderAll();
  atualizarValorComandaPreview();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
