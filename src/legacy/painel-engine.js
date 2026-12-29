/* eslint-disable */
// Legacy dashboard engine ported verbatim from the original Painel_LATAM.html.
// It runs as a classic browser script (global functions, inline onclick handlers).
// Data arrays are provided by the page loader on window.__PAINEL_DATA__.
const filterOptions = window.__PAINEL_DATA__.filterOptions;
const npsData = window.__PAINEL_DATA__.npsData;
const fcrData = window.__PAINEL_DATA__.fcrData;
const quartisData = window.__PAINEL_DATA__.quartisData;
Chart.register(ChartDataLabels);

const ordemMesesOficial = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];

let activeTab = 'NPS';
let tipoPeriodo = 'Mensal';
let subPeriodoVal = 'TODOS';
let selectedSemanas = [];
let lockedChartWeek = null;
let pinnedWeekForDailyView = null;
let periodKeyMode = 'm';
let isInsightsOpen = false;
let isAnaliseOpen = false;
let analiseColumnsChartInstance = null;
let openFilterKey = null;
let selectedQuartisTabela = ['Q1', 'Q2', 'Q3', 'Q4'];

const navPages = ['NPS', 'FCR', 'Corte', 'Rechamada', 'Transferencia', 'Shortcall'];

let selectedFilters = {
    mes: [], supervisor: [], agente_filtro: [], estado: [], site: [], modelo: [], canal: [], turno: [], canalContato: [], sag: [], tipo: [], safra: [], estadoChamada: []
};

let currentView = 'SAG';
let targetSag = 'TODAS';
let selectedSup = null;
let selectedAgentBp = null;
let selectedAgentName = null;

let viewHistory = [];

let sortCol = 'score';
let sortDir = 'desc';

let compDropdownOpen = false;
let compSelectedMonths = [];
let weeklyChartInstance = null;

let expandedAgentBp = null;
let activePreFilter = null;

const filterLabels = {
    mes: 'Mês', supervisor: 'Supervisor', agente_filtro: 'Agente (BP)', estado: 'Estado', site: 'Site',
    modelo: 'Modelo de Trabalho', canal: 'Canal', turno: 'Turno', canalContato: 'Canal de contato', sag: 'SAG', tipo: 'Tipo', safra: 'Safra', estadoChamada: 'Estado da Última Chamada'
};

function toggleQuartilTabelaFilter(qLabel, singleOnly = false) {
    if (singleOnly) {
        if (selectedQuartisTabela.length === 1 && selectedQuartisTabela[0] === qLabel) {
            selectedQuartisTabela = ['Q1', 'Q2', 'Q3', 'Q4'];
        } else {
            selectedQuartisTabela = [qLabel];
        }
    } else {
        const idx = selectedQuartisTabela.indexOf(qLabel);
        if (idx > -1) {
            if (selectedQuartisTabela.length > 1) {
                selectedQuartisTabela.splice(idx, 1);
            }
        } else {
            selectedQuartisTabela.push(qLabel);
            selectedQuartisTabela.sort((a, b) => a.localeCompare(b));
        }
    }
    renderTable();
}

function resetQuartisTabelaFilter() {
    selectedQuartisTabela = ['Q1', 'Q2', 'Q3', 'Q4'];
    renderTable();
}

function toggleFiltersBody(btn) {
    const body = document.getElementById('filters-body');
    if (!body) return;
    const isNowCollapsed = body.classList.toggle('is-collapsed');
    if (btn) {
        btn.setAttribute('aria-expanded', String(!isNowCollapsed));
        const icon = btn.querySelector('i');
        if (icon) {
            icon.classList.toggle('rotate-180', isNowCollapsed);
        }
    }
}

function voltarParaVisaoSemanas() {
    pinnedWeekForDailyView = null;
    lockedChartWeek = null;
    const tip = document.getElementById('weekly-chart-tooltip');
    if (tip) tip.classList.add('hidden');
    renderWeeklyChart();
}

function applyPreFilter(presetKey) {
    if (activePreFilter === presetKey) {
        activePreFilter = null;
        selectedFilters.site = [];
        selectedFilters.estado = [];
        selectedFilters.modelo = [];
        selectedFilters.canal = [];
    } else {
        activePreFilter = presetKey;
        selectedFilters.site = [];
        selectedFilters.estado = [];
        selectedFilters.modelo = [];
        selectedFilters.canal = [];

        switch (presetKey) {
            case 'SP_HOME':
                selectedFilters.estado = ['SP'];
                selectedFilters.modelo = ['HOME OFFICE'];
                break;
            case 'SP_PRESENCIAL':
                selectedFilters.estado = ['SP'];
                selectedFilters.modelo = ['PRESENCIAL'];
                break;
            case 'SP_VOZ':
                selectedFilters.estado = ['SP'];
                selectedFilters.canal = ['VOZ'];
                break;
            case 'SP_NO_VOZ':
                selectedFilters.estado = ['SP'];
                selectedFilters.canal = ['NO VOZ'];
                break;
            case 'SSA_HOME':
                selectedFilters.estado = ['SSA'];
                selectedFilters.modelo = ['HOME OFFICE'];
                break;
            case 'SSA_PRESENCIAL':
                selectedFilters.estado = ['SSA'];
                selectedFilters.modelo = ['PRESENCIAL'];
                break;
            case 'SSA_VOZ':
                selectedFilters.estado = ['SSA'];
                selectedFilters.canal = ['VOZ'];
                break;
            case 'SSA_NO_VOZ':
                selectedFilters.estado = ['SSA'];
                selectedFilters.canal = ['NO VOZ'];
                break;
        }
    }
    renderFilterDropdowns();
    renderTable();
}

function pushStateToHistory() {
    viewHistory.push({
        view: currentView,
        sag: targetSag,
        sup: selectedSup,
        agBp: selectedAgentBp,
        agName: selectedAgentName
    });
}

function init() {
    renderTabs();
    renderFilterDropdowns();
    onTipoPeriodoChange('Mensal');
    renderTable();
}

function renderTabs() {
    window.dispatchEvent(new CustomEvent('painel:tab', { detail: activeTab }));
    const tabsNav = document.getElementById('nav-tabs');
    if (!tabsNav) return;
    tabsNav.innerHTML = navPages.map(page => `
        <button onclick="changeTab('${page}')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === page ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-105' : 'bg-background hover:bg-border text-gray-300'}">
            ${page}
        </button>
    `).join('');
}

function toggleSortColumn(col) {
    if (sortCol === col) {
        sortDir = sortDir === 'desc' ? 'asc' : 'desc';
    } else {
        sortCol = col;
        sortDir = 'desc';
    }
    renderTable();
}

function clearSortRules() {
    sortCol = 'score';
    sortDir = 'desc';
    renderTable();
}

function getSortHeaderHTML(col, labelName) {
    let icon = '<i class="fa-solid fa-sort text-gray-600 ml-1 text-[10px]"></i>';
    if (sortCol === col) {
        const arrow = sortDir === 'desc' ? 'fa-sort-down' : 'fa-sort-up';
        icon = `<i class="fa-solid ${arrow} text-primary ml-1 text-[10px]"></i>`;
    }
    return `
        <th class="p-3.5 cursor-pointer hover:text-white select-none transition-colors whitespace-nowrap" onclick="toggleSortColumn('${col}')">
            <div class="flex items-center justify-center gap-1">
                <span>${labelName}</span>
                ${icon}
            </div>
        </th>
    `;
}

function sortList(list, nameKey = 'name') {
    if (!sortCol) return list;
    return list.sort((a, b) => {
        let valA = a[sortCol];
        let valB = b[sortCol];
        if (sortCol === 'name') {
            valA = (a[nameKey] || '').toString();
            valB = (b[nameKey] || '').toString();
            const cmp = valA.localeCompare(valB);
            return sortDir === 'asc' ? cmp : -cmp;
        }
        valA = Number(valA) || 0;
        valB = Number(valB) || 0;
        return sortDir === 'asc' ? valA - valB : valB - valA;
    });
}

function toggleAgentExpand(bp) {
    if (expandedAgentBp === bp) {
        expandedAgentBp = null;
    } else {
        expandedAgentBp = bp;
    }
    renderTable();
}

function goBackPanel() {
    expandedAgentBp = null;
    if (viewHistory.length > 0) {
        const lastState = viewHistory.pop();
        currentView = lastState.view;
        targetSag = lastState.sag;
        selectedSup = lastState.sup;
        selectedAgentBp = lastState.agBp;
        selectedAgentName = lastState.agName;
    } else {
        currentView = 'SAG';
        targetSag = 'TODAS';
        selectedSup = null;
        selectedAgentBp = null;
        selectedAgentName = null;
    }
    renderTable();
}

function navigateTo(view, params = {}) {
    pushStateToHistory();
    currentView = view;
    if (params.sag !== undefined) targetSag = params.sag;
    if (params.sup !== undefined) selectedSup = params.sup;
    if (params.agBp !== undefined) selectedAgentBp = params.agBp;
    if (params.agName !== undefined) selectedAgentName = params.agName;
    expandedAgentBp = null;
    renderTable();
}

function toggleInsightsAccordion() {
    isInsightsOpen = !isInsightsOpen;
    const container = document.getElementById('insights-cascade-container');
    const icon = document.getElementById('icon-accordion-arrow');

    if (isInsightsOpen) {
        document.getElementById('insight-tab-indicator').innerText = activeTab;
        generateAndRenderInsights();
        container.classList.remove('max-h-0', 'opacity-0');
        container.classList.add('max-h-[3500px]', 'opacity-100', 'mb-6');
        if (icon) icon.style.transform = 'rotate(180deg)';
    } else {
        container.classList.remove('max-h-[3500px]', 'opacity-100', 'mb-6');
        container.classList.add('max-h-0', 'opacity-0');
        if (icon) icon.style.transform = 'rotate(0deg)';
    }
}

function computeNpsInsights(sourceData, totalFilteredD, totalFilteredP, totalFilteredN, totalFilteredTot, currentNps) {
    const sagMap = {};
    const canalMap = {};
    const modelMap = {};
    const supMap = {};
    const motMap = {};
    const weekMap = {};

    sourceData.forEach(item => {
        if (!sagMap[item.sag]) sagMap[item.sag] = { d: 0, n: 0, p: 0, tot: 0 };
        sagMap[item.sag].d += item.d; sagMap[item.sag].n += item.n; sagMap[item.sag].p += item.p; sagMap[item.sag].tot += (item.d + item.n + item.p);

        if (!canalMap[item.canal]) canalMap[item.canal] = { d: 0, n: 0, p: 0, tot: 0 };
        canalMap[item.canal].d += item.d; canalMap[item.canal].n += item.n; canalMap[item.canal].p += item.p; canalMap[item.canal].tot += (item.d + item.n + item.p);

        if (!modelMap[item.modelo]) modelMap[item.modelo] = { d: 0, n: 0, p: 0, tot: 0 };
        modelMap[item.modelo].d += item.d; modelMap[item.modelo].n += item.n; modelMap[item.modelo].p += item.p; modelMap[item.modelo].tot += (item.d + item.n + item.p);

        if (!supMap[item.supervisor]) supMap[item.supervisor] = { d: 0, n: 0, p: 0, tot: 0 };
        supMap[item.supervisor].d += item.d; supMap[item.supervisor].tot += (item.d + item.n + item.p);

        if (item.motivo && item.motivo !== 'N/A') {
            if (!motMap[item.motivo]) motMap[item.motivo] = { d: 0, p: 0, tot: 0 };
            motMap[item.motivo].d += item.d; motMap[item.motivo].p += item.p; motMap[item.motivo].tot += (item.d + item.n + item.p);
        }

        if (!weekMap[item.semana]) weekMap[item.semana] = { d: 0, p: 0, tot: 0 };
        weekMap[item.semana].d += item.d; weekMap[item.semana].p += item.p; weekMap[item.semana].tot += (item.d + item.n + item.p);
    });

    let worstSag = 'N/A', maxDetrPct = 0;
    Object.keys(sagMap).forEach(s => {
        if (totalFilteredD > 0) {
            const pct = (sagMap[s].d / totalFilteredD) * 100;
            if (pct > maxDetrPct) { maxDetrPct = pct; worstSag = s; }
        }
    });

    let bestGrp = 'N/A', bestGrpScore = -999;
    let worstGrp = 'N/A', worstGrpScore = 999;
    Object.keys(sagMap).forEach(s => {
        const ent = sagMap[s];
        if (ent.tot > 0) {
            const sc = Math.round(((ent.p - ent.d) / ent.tot) * 100);
            if (sc > bestGrpScore) { bestGrpScore = sc; bestGrp = s; }
            if (sc < worstGrpScore) { worstGrpScore = sc; worstGrp = s; }
        }
    });
    const gapPerformance = (bestGrpScore !== -999 && worstGrpScore !== 999) ? (bestGrpScore - worstGrpScore) : 0;

    const pctNeutros = totalFilteredTot > 0 ? ((totalFilteredN / totalFilteredTot) * 100).toFixed(1) : 0;
    const npsSimuladoNeutros = totalFilteredTot > 0 ? Math.round((((totalFilteredP + (totalFilteredN * 0.5)) - totalFilteredD) / totalFilteredTot) * 100) : currentNps;
    const ganhoPonte = npsSimuladoNeutros - currentNps;

    let worstWeek = 'N/A', worstWeekScore = 999;
    Object.keys(weekMap).forEach(w => {
        const tot = weekMap[w].tot;
        if (tot > 0) {
            const sc = Math.round(((weekMap[w].p - weekMap[w].d) / tot) * 100);
            if (sc < worstWeekScore) { worstWeekScore = sc; worstWeek = `W${w}`; }
        }
    });

    let topSupOfensor = 'N/A', topSupDetrPct = 0;
    Object.keys(supMap).forEach(sp => {
        if (totalFilteredD > 0) {
            const pct = (supMap[sp].d / totalFilteredD) * 100;
            if (pct > topSupDetrPct) { topSupDetrPct = pct; topSupOfensor = sp; }
        }
    });

    let worstCanal = 'N/A', maxCanalDetrPct = 0;
    Object.keys(canalMap).forEach(c => {
        if (totalFilteredD > 0) {
            const pct = (canalMap[c].d / totalFilteredD) * 100;
            if (pct > maxCanalDetrPct) { maxCanalDetrPct = pct; worstCanal = c; }
        }
    });

    let bestModel = 'N/A', bestModelScore = -999;
    Object.keys(modelMap).forEach(m => {
        const tot = modelMap[m].tot;
        if (tot > 0) {
            const sc = Math.round(((modelMap[m].p - modelMap[m].d) / tot) * 100);
            if (sc > bestModelScore) { bestModelScore = sc; bestModel = m; }
        }
    });

    const alavancagemBase = totalFilteredTot > 0 ? (totalFilteredP / totalFilteredTot * 100).toFixed(1) : 0;

    let topMotivoD = 'N/A', topMotivoDPct = 0;
    let topMotivoP = 'N/A', topMotivoPPct = 0;
    Object.keys(motMap).forEach(m => {
        if (totalFilteredD > 0) {
            const pctD = (motMap[m].d / totalFilteredD) * 100;
            if (pctD > topMotivoDPct) { topMotivoDPct = pctD; topMotivoD = m; }
        }
        if (totalFilteredP > 0) {
            const pctP = (motMap[m].p / totalFilteredP) * 100;
            if (pctP > topMotivoPPct) { topMotivoPPct = pctP; topMotivoP = m; }
        }
    });

    const totalAgentesUnicos = [...new Set(sourceData.map(x => x.agente))].length;
    const totalSemanasAnalisadas = Object.keys(weekMap).length;

    return {
        worstSag, maxDetrPct, bestGrp, bestGrpScore, worstGrp, worstGrpScore, gapPerformance,
        pctNeutros, npsSimuladoNeutros, ganhoPonte, worstWeek, worstWeekScore,
        topSupOfensor, topSupDetrPct, worstCanal, maxCanalDetrPct, bestModel, bestModelScore,
        alavancagemBase, topMotivoD, topMotivoDPct, topMotivoP, topMotivoPPct,
        totalAgentesUnicos, totalSemanasAnalisadas, totalFilteredTot,
    };
}

function renderNpsInsightsHTML(insights) {
    const {
        worstSag, maxDetrPct, bestGrp, bestGrpScore, worstGrp, worstGrpScore, gapPerformance,
        pctNeutros, npsSimuladoNeutros, ganhoPonte, worstWeek, worstWeekScore,
        topSupOfensor, topSupDetrPct, worstCanal, maxCanalDetrPct, bestModel, bestModelScore,
        alavancagemBase, topMotivoD, topMotivoDPct, topMotivoP, topMotivoPPct,
        totalAgentesUnicos, totalSemanasAnalisadas, totalFilteredTot,
    } = insights;

    return `
            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-primary flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-chart-pie"></i> 1. Volumetria & Concentração por SAG
                </div>
                <div class="text-gray-300 leading-relaxed">
                    A SAG <b>${worstSag}</b> responde por <b class="text-rose-400">${maxDetrPct.toFixed(1)}%</b> de todos os detratores do filtro selecionado no período.
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-indigo-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-ranking-star"></i> 2. Disparidade de Performance
                </div>
                <div class="text-gray-300 leading-relaxed">
                    Líder: <b>${bestGrp}</b> (<b class="text-emerald-400">${bestGrpScore} pts</b>) vs Menor: <b>${worstGrp}</b> (<b class="text-rose-400">${worstGrpScore} pts</b>). Amplitude de <b class="text-amber-300">${gapPerformance} pts</b>.
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-emerald-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-bullseye"></i> 3. Conversão de Neutros (Ponte)
                </div>
                <div class="text-gray-300 leading-relaxed">
                    O filtro possui <b>${pctNeutros}%</b> de notas Neutras (7-8). Converter 50% desses clientes eleva o NPS para <b class="text-emerald-400">+${ganhoPonte} pts</b> (total ${npsSimuladoNeutros} pts).
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-rose-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-calendar-xmark"></i> 4. Semana Crítica
                </div>
                <div class="text-gray-300 leading-relaxed">
                    A semana <b>${worstWeek}</b> concentrou a menor nota de satisfação no filtro (<b class="text-rose-400">${worstWeekScore === 999 ? 0 : worstWeekScore} pts</b>).
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-amber-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-user-ninja"></i> 5. Curva ABC por Supervisor
                </div>
                <div class="text-gray-300 leading-relaxed">
                    Atendimentos vinculados ao supervisor <b>${topSupOfensor}</b> representam <b class="text-rose-400">${topSupDetrPct.toFixed(1)}%</b> do volume total de detratores.
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-sky-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-arrows-rotate"></i> 6. Frequência e Recorrência (Canal)
                </div>
                <div class="text-gray-300 leading-relaxed">
                    O canal <b>${worstCanal}</b> concentra a maior taxa de detração recorrente (<b class="text-rose-400">${maxCanalDetrPct.toFixed(1)}%</b> dos insatisfeitos).
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-blue-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-stopwatch"></i> 7. Eficiência vs. Satisfação
                </div>
                <div class="text-gray-300 leading-relaxed">
                    Chamadas atendidas no modelo <b>${bestModel}</b> obtiveram o melhor NPS médio de <b class="text-emerald-400">${bestModelScore} pts</b> no período.
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-purple-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-chart-line"></i> 8. Matriz de Alavancagem
                </div>
                <div class="text-gray-300 leading-relaxed">
                    Proporção de promotores na base ativa mantida em <b class="text-emerald-400">${alavancagemBase}%</b> com <b class="text-white">${totalFilteredTot.toLocaleString('pt-BR')}</b> pesquisas.
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-pink-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-comments"></i> 9. Análise de Sentimento (Motivos)
                </div>
                <div class="text-gray-300 leading-relaxed">
                    Ofensor principal: "<b>${topMotivoD}</b>" (<b class="text-rose-400">${topMotivoDPct.toFixed(1)}%</b>) | Destaque Positivo: "<b>${topMotivoP}</b>" (<b class="text-emerald-400">${topMotivoPPct.toFixed(1)}%</b>).
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-teal-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-users"></i> 10. Consistência da Equipe
                </div>
                <div class="text-gray-300 leading-relaxed">
                    A base atual contempla <b class="text-white">${totalAgentesUnicos} agentes ativos</b> gerando dados nos filtros selecionados.
                </div>
            </div>

            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow">
                <div class="font-bold text-yellow-400 flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-clock-rotate-left"></i> 11. Sazonalidade Temporal
                </div>
                <div class="text-gray-300 leading-relaxed">
                    Análise temporal distribuída ao longo de <b class="text-white">${totalSemanasAnalisadas} semanas operacionais</b> contínuas.
                </div>
            </div>
        `;
}

function generateAndRenderInsights() {
    const wrapper = document.getElementById('insights-content-wrapper');
    if (!wrapper) return;

    const rawSource = activeTab === 'NPS' ? filterList(npsData) : filterList(quartisData);
    const sourceData = rawSource.filter(item =>
        item.agente !== 'DUMMY_ABD_KONECTA BR' &&
        !item.agente.includes('DUMMY_ABD_KONECTA')
    );

    if (sourceData.length === 0) {
        wrapper.innerHTML = `<div class="col-span-full p-6 text-center text-gray-500 font-bold">Sem dados suficientes com os filtros selecionados para gerar insights.</div>`;
        return;
    }

    let htmlInsights = "";

    if (activeTab === 'NPS') {
        const totalFilteredD = sourceData.reduce((a, b) => a + b.d, 0);
        const totalFilteredN = sourceData.reduce((a, b) => a + b.n, 0);
        const totalFilteredP = sourceData.reduce((a, b) => a + b.p, 0);
        const totalFilteredTot = totalFilteredD + totalFilteredN + totalFilteredP;
        const currentNps = totalFilteredTot > 0 ? Math.round(((totalFilteredP - totalFilteredD) / totalFilteredTot) * 100) : 0;

        const insights = computeNpsInsights(sourceData, totalFilteredD, totalFilteredP, totalFilteredN, totalFilteredTot, currentNps);
        htmlInsights = renderNpsInsightsHTML(insights);
    } else {
        const metricKey = activeTab === 'Corte' ? 'corte' : (activeTab === 'Rechamada' ? 'rechamada' : 'transf');
        const totalQtd = sourceData.reduce((a, b) => a + b[metricKey + '_qtd'], 0);
        const totalCham = sourceData.reduce((a, b) => a + b.total_chamadas, 0);
        const totalPct = totalCham > 0 ? ((totalQtd / totalCham) * 100).toFixed(2) : "0.00";

        htmlInsights = `
            <div class="bg-background p-4 rounded-xl flex flex-col gap-2 shadow col-span-full">
                <div class="font-bold text-primary flex items-center gap-2 pb-2">
                    <i class="fa-solid fa-chart-pie"></i> Diagnóstico Dinâmico de ${activeTab}
                </div>
                <div class="text-gray-300 leading-relaxed">
- <b>Taxa Consolidada Filtrada:</b> <b class="text-white">${totalPct}%</b> (${totalQtd.toLocaleString('pt-BR')} ocorrências de ${totalCham.toLocaleString('pt-BR')} chamadas).<br>
- <b>Ação Sugerida:</b> Avaliar operadores no Q4 e aplicar treinamento focado em retenção de chamadas e redução de procedência técnica.
                </div>
            </div>
        `;
    }

    wrapper.innerHTML = htmlInsights;
}

function onTipoPeriodoChange(val) {
    tipoPeriodo = val;
    const container = document.getElementById('sub-periodo-container');
    if (!container) return;

    let nextMode = 'm';
    let optionsHTML = '';

    if (val === 'Mensal') {
        nextMode = 'm';
        optionsHTML = `<option value="TODOS">Todos os Meses</option>
                ${filterOptions.mes.map(m => `<option value="${m}">${m}</option>`).join('')}`;
    } else if (val === 'Quarter') {
        nextMode = 't';
        optionsHTML = `<option value="TODOS">Todos os Quarters</option>
                <option value="T1">Q1</option>
                <option value="T2">Q2</option>
                <option value="T3">Q3</option>
                <option value="T4">Q4</option>`;
    } else if (val === 'Semestral') {
        nextMode = 's';
        optionsHTML = `<option value="TODOS">Todos os Semestres</option>
                <option value="S1">1º Semestre</option>
                <option value="S2">2º Semestre</option>`;
    } else if (val === 'Anual') {
        nextMode = 'a';
        optionsHTML = `<option value="TODOS">Ano Completo</option>`;
    }

    periodKeyMode = nextMode;
    container.innerHTML = `
            <select id="select-sub-periodo" onchange="onSubPeriodoChange(this.value)" class="bg-card text-white rounded-lg p-1.5 outline-none">
                ${optionsHTML}
            </select>
        `;
    subPeriodoVal = 'TODOS';
    selectedFilters.mes = [];
    renderFilterDropdowns();
    renderTable();
}

function onSubPeriodoChange(val) {
    subPeriodoVal = val;
    if (subPeriodoVal !== 'TODOS') {
        selectedFilters.mes = [];
    }
    renderFilterDropdowns();
    renderTable();
}

function toggleSemanaGrafico(weekNum) {
    const strW = String(weekNum);
    const idx = selectedSemanas.indexOf(strW);
    if (idx > -1) {
        selectedSemanas.splice(idx, 1);
        if (lockedChartWeek === strW) lockedChartWeek = null;
    } else {
        selectedSemanas = [strW];
        lockedChartWeek = strW;
    }
    renderTable();
}

function limparSemanaGrafico() {
    selectedSemanas = [];
    lockedChartWeek = null;
    pinnedWeekForDailyView = null;
    const tip = document.getElementById('weekly-chart-tooltip');
    if (tip) tip.classList.add('hidden');
    renderTable();
}

function renderFilterDropdowns() {
    const container = document.getElementById('filters-container');
    if (!container) return;
    container.innerHTML = Object.keys(filterLabels).map(key => {
        if (key === 'mes' && subPeriodoVal !== 'TODOS') {
            return '';
        }

        const label = filterLabels[key];
        const opts = filterOptions[key] || [];
        const count = selectedFilters[key].length;
        const badgeText = count === 0 ? 'Todos' : `${count} sel.`;
        const isOpen = openFilterKey === key;

        return `
            <div class="relative flex flex-col gap-1 dropdown-wrapper ${isOpen ? 'is-open z-[60]' : 'z-30'}" onclick="event.stopPropagation()">
                <label class="font-bold text-gray-400 uppercase tracking-wider text-[10px]">${label}</label>
                <button type="button" onclick="toggleDropdown('${key}')" class="bg-background hover:bg-surface-hover/60 text-white rounded-xl p-2 text-xs text-left flex justify-between items-center transition-colors border border-border/80">
                    <span class="truncate text-gray-200" id="label-${key}">${badgeText}</span>
                    <i class="fa-solid fa-chevron-down text-[10px] text-gray-400"></i>
                </button>
                
                <div id="dropdown-${key}" class="${isOpen ? '' : 'hidden'} absolute top-12 left-0 w-full min-w-[210px] bg-popover text-popover-foreground border border-border rounded-xl shadow-2xl z-[90] p-2 max-h-56 flex flex-col gap-2">
                    <input type="text" oninput="filterDropdownOptions('${key}', this.value)" placeholder="Pesquisar..." class="w-full bg-background text-white text-xs p-1.5 rounded-lg outline-none border border-border/70">
                    <div class="flex justify-between pb-1 text-[10px] text-gray-400 font-bold">
                        <button type="button" onclick="selectAll('${key}')" class="hover:text-primary">Todos</button>
                        <button type="button" onclick="deselectAll('${key}')" class="hover:text-primary">Limpar</button>
                    </div>
                    <div class="overflow-y-auto flex-1 flex flex-col" id="options-list-${key}">
                        ${opts.map(opt => `
                            <label class="flex items-center gap-2 p-1.5 hover:bg-background rounded-lg cursor-pointer text-xs select-none option-item" data-val="${opt.toLowerCase()}">
                                <input type="checkbox" onchange="toggleOption('${key}', '${opt}')" ${selectedFilters[key].includes(opt) ? 'checked' : ''} class="accent-primary rounded cursor-pointer">
                                <span class="truncate">${opt}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function filterDropdownOptions(key, search) {
    const list = document.getElementById('options-list-' + key);
    if (!list) return;
    const items = list.querySelectorAll('.option-item');
    const query = search.toLowerCase().trim();
    items.forEach(item => {
        const val = item.getAttribute('data-val');
        item.style.display = val.includes(query) ? 'flex' : 'none';
    });
}

function toggleDropdown(key) {
    openFilterKey = openFilterKey === key ? null : key;
    Object.keys(filterLabels).forEach(k => {
        const wrapper = document.getElementById('dropdown-' + k)?.closest('.dropdown-wrapper');
        const el = document.getElementById('dropdown-' + k);
        if (k === openFilterKey) {
            if (el) el.classList.remove('hidden');
            if (wrapper) {
                wrapper.classList.add('is-open', 'z-[60]');
                wrapper.classList.remove('z-30');
            }
        } else {
            if (el) el.classList.add('hidden');
            if (wrapper) {
                wrapper.classList.remove('is-open', 'z-[60]');
                wrapper.classList.add('z-30');
            }
        }
    });
}

function closeAllDropdowns(e) {
    if (e && e.target && e.target.closest && (e.target.closest('.dropdown-wrapper') || e.target.closest('#comp-month-dropdown') || e.target.closest('#btn-comp-dropdown'))) {
        return;
    }
    openFilterKey = null;
    document.querySelectorAll('[id^="dropdown-"]').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('#filters-body .dropdown-wrapper').forEach(w => {
        w.classList.remove('is-open', 'z-[60]');
        w.classList.add('z-30');
    });
    if (compDropdownOpen) {
        compDropdownOpen = false;
        const d = document.getElementById('comp-month-dropdown');
        if (d) d.classList.add('hidden');
    }
}

function toggleOption(key, val) {
    const idx = selectedFilters[key].indexOf(val);
    if (idx > -1) selectedFilters[key].splice(idx, 1);
    else selectedFilters[key].push(val);
    updateDropdownLabel(key);
    renderTable();
}

function selectAll(key) {
    selectedFilters[key] = [...filterOptions[key]];
    renderFilterDropdowns();
    renderTable();
}

function deselectAll(key) {
    selectedFilters[key] = [];
    renderFilterDropdowns();
    renderTable();
}

function updateDropdownLabel(key) {
    const count = selectedFilters[key].length;
    const lbl = document.getElementById('label-' + key);
    if (lbl) lbl.innerText = count === 0 ? 'Todos' : `${count} sel.`;
}

function clearAllFilters() {
    activePreFilter = null;
    openFilterKey = null;
    pinnedWeekForDailyView = null;
    Object.keys(selectedFilters).forEach(k => selectedFilters[k] = []);
    const dStart = document.getElementById('date-start');
    const dEnd = document.getElementById('date-end');
    if (dStart) dStart.value = '';
    if (dEnd) dEnd.value = '';
    selectedSemanas = [];
    lockedChartWeek = null;
    const tip = document.getElementById('weekly-chart-tooltip');
    if (tip) tip.classList.add('hidden');
    expandedAgentBp = null;
    renderFilterDropdowns();
    renderTable();
}

function changeTab(page) {
    activeTab = page;
    expandedAgentBp = null;
    pinnedWeekForDailyView = null;
    lockedChartWeek = null;
    const lbl = document.getElementById('active-tab-label');
    if (lbl) lbl.innerText = page;
    resetToSagView();
    renderTabs();
    renderTable();
}

function openSagModal(sag) {
    targetSag = sag;
    document.getElementById('modal-sag-title').innerText = sag;
    document.getElementById('sag-modal').classList.remove('hidden');
}

function closeSagModal() {
    document.getElementById('sag-modal').classList.add('hidden');
}

function openSupervisorModal(sup, e) {
    if (e) e.stopPropagation();
    selectedSup = sup;
    document.getElementById('modal-sup-title').innerText = sup;
    document.getElementById('supervisor-modal').classList.remove('hidden');
}

function closeSupervisorModal() {
    document.getElementById('supervisor-modal').classList.add('hidden');
}

function openAgentModal(bp, agName, e) {
    if (e) e.stopPropagation();
    selectedAgentBp = bp;
    selectedAgentName = agName;
    document.getElementById('modal-agent-title').innerText = agName;
    document.getElementById('agent-modal').classList.remove('hidden');
}

function closeAgentModal() {
    document.getElementById('agent-modal').classList.add('hidden');
}

function actionOpenSupervisors() {
    closeSagModal();
    navigateTo('SUPERVISORES', { sag: targetSag });
}

function actionOpenAgentesGeral() {
    closeSagModal();
    navigateTo('AGENTES_GERAL', { sag: targetSag });
}

function actionOpenComparativo() {
    closeSagModal();
    if (compSelectedMonths.length === 0 && filterOptions.mes.length > 0) {
        compSelectedMonths = filterOptions.mes.slice(-3);
    }
    selectedFilters.mes = [];
    renderFilterDropdowns();
    navigateTo('COMPARATIVO', { sag: targetSag });
}

function actionOpenAgentesSupervisor() {
    closeSupervisorModal();
    navigateTo('AGENTE_SINGLE', { sup: selectedSup });
}

function actionOpenComparativoEquipe() {
    closeSupervisorModal();
    selectedFilters.supervisor = [selectedSup];
    if (compSelectedMonths.length === 0 && filterOptions.mes.length > 0) {
        compSelectedMonths = filterOptions.mes.slice(-3);
    }
    selectedFilters.mes = [];
    renderFilterDropdowns();
    navigateTo('COMPARATIVO', { sup: selectedSup });
}

function actionToggleExpandAgent() {
    closeAgentModal();
    toggleAgentExpand(selectedAgentBp);
}

function actionOpenComparativoAgente() {
    closeAgentModal();
    if (compSelectedMonths.length === 0 && filterOptions.mes.length > 0) {
        compSelectedMonths = filterOptions.mes.slice(-3);
    }
    selectedFilters.mes = [];
    renderFilterDropdowns();
    navigateTo('COMPARATIVO', { agBp: selectedAgentBp, agName: selectedAgentName });
}

function resetToSagView() {
    viewHistory = [];
    currentView = 'SAG';
    targetSag = 'TODAS';
    selectedSup = null;
    selectedAgentBp = null;
    selectedAgentName = null;
    expandedAgentBp = null;
    renderTable();
}

function toggleCompMonthDropdown(e) {
    if (e) e.stopPropagation();
    compDropdownOpen = !compDropdownOpen;
    renderTable();
}

function closeCompDropdown() {
    compDropdownOpen = false;
    renderTable();
}

function clearCompMonths() {
    compSelectedMonths = [];
    renderTable();
}

function toggleCompMonth(m) {
    const idx = compSelectedMonths.indexOf(m);
    if (idx > -1) {
        if (compSelectedMonths.length > 1) compSelectedMonths.splice(idx, 1);
    } else {
        compSelectedMonths.push(m);
    }
    compSelectedMonths.sort((a, b) => ordemMesesOficial.indexOf(a) - ordemMesesOficial.indexOf(b));
    selectedFilters.mes = [];
    renderFilterDropdowns();
    renderTable();
}

function filterList(dataList, overrideMes = null, ignoreSemanas = false) {
    const agentSearch = document.getElementById('agent-search-input') ? document.getElementById('agent-search-input').value.toLowerCase().trim() : '';
    const dStartVal = document.getElementById('date-start') ? document.getElementById('date-start').value : '';
    const dEndVal = document.getElementById('date-end') ? document.getElementById('date-end').value : '';

    return dataList.filter(item => {
        let matchTime = true;
        if (overrideMes) {
            matchTime = item.mes === overrideMes;
        } else {
            if (tipoPeriodo === 'Mensal' && subPeriodoVal !== 'TODOS') {
                matchTime = item.mes === subPeriodoVal;
            } else if (tipoPeriodo === 'Quarter' && subPeriodoVal !== 'TODOS') {
                if (subPeriodoVal === 'T1') matchTime = ['JANEIRO', 'FEVEREIRO', 'MARÇO'].includes(item.mes);
                if (subPeriodoVal === 'T2') matchTime = ['ABRIL', 'MAIO', 'JUNHO'].includes(item.mes);
                if (subPeriodoVal === 'T3') matchTime = ['JULHO', 'AGOSTO', 'SETEMBRO'].includes(item.mes);
                if (subPeriodoVal === 'T4') matchTime = ['OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'].includes(item.mes);
            } else if (tipoPeriodo === 'Semestral' && subPeriodoVal !== 'TODOS') {
                if (subPeriodoVal === 'S1') matchTime = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO'].includes(item.mes);
                if (subPeriodoVal === 'S2') matchTime = ['JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'].includes(item.mes);
            }
        }

        if (matchTime && selectedFilters.mes.length > 0) {
            matchTime = selectedFilters.mes.includes(item.mes);
        }

        let matchSemana = true;
        if (!ignoreSemanas && selectedSemanas.length > 0) {
            matchSemana = selectedSemanas.includes(String(item.semana));
        }

        let matchDateRange = true;
        if (dStartVal && item.data) matchDateRange = matchDateRange && (item.data >= dStartVal);
        if (dEndVal && item.data) matchDateRange = matchDateRange && (item.data <= dEndVal);

        const matchSearch = !agentSearch || (item.agente && item.agente.toLowerCase().includes(agentSearch)) || (item.bp_agente && item.bp_agente.toLowerCase().includes(agentSearch));

        return matchTime && matchSemana && matchDateRange && matchSearch &&
               (selectedFilters.supervisor.length === 0 || selectedFilters.supervisor.includes(item.supervisor)) &&
               (selectedFilters.agente_filtro.length === 0 || selectedFilters.agente_filtro.includes(item.agente_formatado)) &&
               (selectedFilters.estado.length === 0 || selectedFilters.estado.includes(item.estado)) &&
               (selectedFilters.site.length === 0 || selectedFilters.site.includes(item.site)) &&
               (selectedFilters.modelo.length === 0 || selectedFilters.modelo.includes(item.modelo)) &&
               (selectedFilters.canal.length === 0 || selectedFilters.canal.includes(item.canal)) &&
               (dataList === quartisData || selectedFilters.turno.length === 0 || selectedFilters.turno.includes(item.turno)) &&
               (dataList === quartisData || selectedFilters.canalContato.length === 0 || selectedFilters.canalContato.includes(item.canalContato)) &&
               (selectedFilters.sag.length === 0 || selectedFilters.sag.includes(item.sag)) &&
               (selectedFilters.tipo.length === 0 || selectedFilters.tipo.includes(item.tipo)) &&
               (selectedFilters.safra.length === 0 || selectedFilters.safra.includes(item.safra)) &&
               (selectedFilters.estadoChamada.length === 0 || selectedFilters.estadoChamada.includes(item.estadoChamada));
    });
}

function getComparisonMonths(filteredNps) {
    const sortedMeses = filterOptions.mes;
    let currentMeses = [...new Set(filteredNps.map(m => m.mes))];
    currentMeses.sort((a, b) => sortedMeses.indexOf(a) - sortedMeses.indexOf(b));

    let m1, m2;
    if (currentMeses.length >= 2) {
        m2 = currentMeses[currentMeses.length - 1];
        m1 = currentMeses[currentMeses.length - 2];
    } else if (currentMeses.length === 1) {
        m2 = currentMeses[0];
        const idx = sortedMeses.indexOf(m2);
        m1 = idx > 0 ? sortedMeses[idx - 1] : m2;
    } else {
        m2 = sortedMeses[sortedMeses.length - 1] || 'M0';
        m1 = sortedMeses[sortedMeses.length - 2] || m2;
    }
    return { m1, m2 };
}

function renderBreadcrumb() {
    const bc = document.getElementById('breadcrumb-container');
    const btnBack = document.getElementById('btn-back-panel');
    const btnClearSort = document.getElementById('btn-clear-sort');
    const periodWrapper = document.getElementById('period-selector-wrapper');

    if (!bc) return;

    if (periodWrapper) {
        if (currentView === 'COMPARATIVO') {
            periodWrapper.classList.add('hidden');
        } else {
            periodWrapper.classList.remove('hidden');
        }
    }

    const parts = [`<button onclick="resetToSagView()" class="hover:text-primary text-gray-300 transition-colors">SAGs</button>`];

    if (currentView === 'SAG') {
        bc.innerHTML = `<span class="text-primary font-bold">SAGs</span>`;
        if (btnBack) btnBack.classList.add('hidden');
    } else {
        if (btnBack) btnBack.classList.remove('hidden');

        if (targetSag && targetSag !== 'TODAS') {
            parts.push(`<button onclick="navigateTo('SUPERVISORES', {sag: '${targetSag}'})" class="hover:text-primary text-gray-300 transition-colors">SAG: ${targetSag}</button>`);
        }

        if (selectedSup) {
            parts.push(`<button onclick="navigateTo('AGENTE_SINGLE', {sup: '${selectedSup}'})" class="hover:text-primary text-gray-300 transition-colors">SUPERVISOR: ${selectedSup}</button>`);
        }

        if (selectedAgentName || selectedAgentBp) {
            const agLabel = selectedAgentName ? `${selectedAgentName} (${selectedAgentBp})` : selectedAgentBp;
            parts.push(`<span class="text-gray-300">AGENTE: ${agLabel}</span>`);
        }

        if (currentView === 'COMPARATIVO') {
            let labelComp = "COMPARATIVO";
            if (selectedAgentName || selectedAgentBp) {
                const agLabel = selectedAgentName ? `${selectedAgentName} (${selectedAgentBp})` : selectedAgentBp;
                labelComp = `COMPARATIVO AGENTE (${agLabel})`;
            } else if (selectedSup) {
                labelComp = `COMPARATIVO EQUIPE (${selectedSup})`;
            } else if (targetSag && targetSag !== 'TODAS') {
                labelComp = `COMPARATIVO SAG (${targetSag})`;
            }
            parts.push(`<span class="text-primary font-bold">${labelComp}</span>`);
        } else if (currentView === 'SUPERVISORES') {
            parts[parts.length - 1] = `<span class="text-primary font-bold">SUPERVISORES: ${targetSag}</span>`;
        } else if (currentView === 'AGENTES_GERAL') {
            parts.push(`<span class="text-primary font-bold">AGENTES GERAL: ${targetSag}</span>`);
        } else if (currentView === 'AGENTE_SINGLE') {
            parts[parts.length - 1] = `<span class="text-primary font-bold">SUPERVISOR: ${selectedSup}</span>`;
        }

        bc.innerHTML = parts.join(' <i class="fa-solid fa-chevron-right text-[9px] text-gray-600"></i> ');
    }

    if (btnClearSort) {
        if (sortCol !== 'score' || sortDir !== 'desc') {
            btnClearSort.classList.remove('hidden');
        } else {
            btnClearSort.classList.add('hidden');
        }
    }
}

function getNpsBadgeHTML(score) {
    if (score < 0) {
        return `<span class="px-2.5 py-1 rounded-md text-xs font-black bg-red-500/10 text-red-400 whitespace-nowrap">${score} pts</span>`;
    }
    return `<span class="px-2.5 py-1 rounded-md text-xs font-black bg-success/10 text-success whitespace-nowrap">${score} pts</span>`;
}

function getQuartileBadge(q) {
    if (!q || q === '—' || q === '-') return `<span class="text-gray-500 font-bold">—</span>`;
    let color = "bg-emerald-500 text-background";
    if (q === 'Q2') color = "bg-blue-500 text-white";
    if (q === 'Q3') color = "bg-amber-500 text-background";
    if (q === 'Q4') color = "bg-rose-500 text-white";
    return `<span class="${color} font-black px-2 py-0.5 rounded text-[11px] inline-block shadow">${q}</span>`;
}

let latestBestMonthMeta = { label: '—', score: 0 };
let latestHeaderZonesMeta = null;

function updateBestMonthGoal() {
    const elBest = document.getElementById('kpi-best-month');
    if (!elBest) return;

    const sourceData = activeTab === 'NPS' ? npsData : quartisData;
    const availableMonths = filterOptions.mes;

    let bestMonth = "—";
    let bestMonthLabel = "—";
    let bestMonthScore = 0;
    let maxVal = -999;

    availableMonths.forEach(m => {
        const listM = sourceData.filter(x => x.mes === m);
        if (listM.length > 0) {
            if (activeTab === 'NPS') {
                const d = listM.reduce((a, b) => a + b.d, 0), p = listM.reduce((a, b) => a + b.p, 0), tot = listM.reduce((a, b) => a + b.d + b.n + b.p, 0);
                if (tot > 0) {
                    const score = Math.round(((p - d) / tot) * 100);
                    if (score > maxVal) { maxVal = score; bestMonth = `${m} (${score} pts)`; bestMonthLabel = m; bestMonthScore = score; }
                }
            } else {
                const metricKey = activeTab === 'Corte' ? 'corte' : (activeTab === 'Rechamada' ? 'rechamada' : 'transf');
                const qtd = listM.reduce((a, b) => a + b[metricKey + '_qtd'], 0), tot = listM.reduce((a, b) => a + b.total_chamadas, 0);
                if (tot > 0) {
                    const pct = Number(((qtd / tot) * 100).toFixed(2));
                    if (maxVal === -999 || pct < maxVal) { maxVal = pct; bestMonth = `${m} (${pct}%)`; bestMonthLabel = m; bestMonthScore = pct; }
                }
            }
        }
    });

    latestBestMonthMeta = { label: bestMonthLabel, score: bestMonthScore };
    elBest.innerText = bestMonth;
}

function renderHeaderEfficiencyZones() {
    const badge = document.getElementById('header-zones-badge');
    const zoneIds = ['exc', 'qual', 'aperf', 'crit'];

    if (activeTab !== 'NPS') {
        latestHeaderZonesMeta = null;
        if (badge) { badge.classList.add('hidden'); badge.innerText = ''; }
        zoneIds.forEach(id => {
            const card = document.getElementById(`zone-card-${id}`);
            if (card) card.classList.add('opacity-50');
            const mainEl = document.getElementById(`zone-${id}-main`);
            const subEl = document.getElementById(`zone-${id}-sub`);
            if (mainEl) mainEl.innerText = '—';
            if (subEl) subEl.innerText = 'Disponível na aba NPS';
        });
        return;
    }

    const filteredNpsCurrent = filterList(npsData);
    if (filteredNpsCurrent.length === 0) {
        latestHeaderZonesMeta = null;
        if (badge) { badge.classList.add('hidden'); badge.innerText = ''; }
        zoneIds.forEach(id => {
            const mainEl = document.getElementById(`zone-${id}-main`);
            const subEl = document.getElementById(`zone-${id}-sub`);
            if (mainEl) mainEl.innerText = '0 (0%)';
            if (subEl) subEl.innerText = 'Sem dados no recorte';
        });
        return;
    }

    const { m1, m2 } = getComparisonMonths(filteredNpsCurrent);
    const m1Data = filterList(npsData, m1);
    const m2Data = filterList(npsData, m2);

    const m1Str = m1.substring(0, 3).toUpperCase();
    const m2Str = m2.substring(0, 3).toUpperCase();

    if (badge) {
        badge.classList.remove('hidden');
        badge.innerText = `${m1Str} VS ${m2Str}`;
    }

    const getZoneCounts = (dataList) => {
        let exc = 0, qual = 0, aperf = 0, crit = 0;
        const agentMap = {};
        dataList.forEach(item => {
            const key = item.agente || item.bp_agente;
            if (!agentMap[key]) agentMap[key] = { d: 0, n: 0, p: 0 };
            agentMap[key].d += item.d;
            agentMap[key].n += item.n;
            agentMap[key].p += item.p;
        });

        const agentKeys = Object.keys(agentMap);
        const total = agentKeys.length;

        agentKeys.forEach(k => {
            const ent = agentMap[k];
            const tot = ent.d + ent.n + ent.p;
            if (tot > 0) {
                const score = Math.round(((ent.p - ent.d) / tot) * 100);
                if (score >= 76) exc++;
                else if (score >= 51) qual++;
                else if (score >= 1) aperf++;
                else crit++;
            }
        });

        const fmtZonePct = (val) => total ? `${((val / total) * 100).toFixed(1).replace('.', ',')}%` : '0,0%';
        const dSum = dataList.reduce((a, b) => a + b.d, 0);
        const pSum = dataList.reduce((a, b) => a + b.p, 0);
        const totSum = dataList.reduce((a, b) => a + b.d + b.n + b.p, 0);
        const monthNps = totSum > 0 ? Math.round(((pSum - dSum) / totSum) * 100) : 0;
        return {
            total,
            monthNps,
            raw: { exc, qual, aperf, crit },
            exc: `${exc.toLocaleString('pt-BR')} (${fmtZonePct(exc)})`,
            qual: `${qual.toLocaleString('pt-BR')} (${fmtZonePct(qual)})`,
            aperf: `${aperf.toLocaleString('pt-BR')} (${fmtZonePct(aperf)})`,
            crit: `${crit.toLocaleString('pt-BR')} (${fmtZonePct(crit)})`
        };
    };

    const z1 = getZoneCounts(m1Data);
    const z2 = getZoneCounts(m2Data);

    latestHeaderZonesMeta = {
        m1Str,
        m2Str,
        m1Nps: z1.monthNps,
        m2Nps: z2.monthNps,
        zones: [
            { id: 'excelencia', label: 'Excelência', range: '76–100', dezCount: z2.raw.exc, novCount: z1.raw.exc },
            { id: 'qualidade', label: 'Qualidade', range: '51–75', dezCount: z2.raw.qual, novCount: z1.raw.qual },
            { id: 'aperfeicoamento', label: 'Aperfeiçoamento', range: '1–50', dezCount: z2.raw.aperf, novCount: z1.raw.aperf },
            { id: 'critica', label: 'Crítica', range: '-100 a 0', dezCount: z2.raw.crit, novCount: z1.raw.crit }
        ]
    };

    if (badge) {
        badge.innerText = `${m1Str} (n=${z1.total.toLocaleString('pt-BR')}) VS ${m2Str} (n=${z2.total.toLocaleString('pt-BR')})`;
    }

    zoneIds.forEach(id => {
        const card = document.getElementById(`zone-card-${id}`);
        if (card) card.classList.remove('opacity-50');
        const mainEl = document.getElementById(`zone-${id}-main`);
        const subEl = document.getElementById(`zone-${id}-sub`);
        if (mainEl) mainEl.innerText = `${m2Str}: ${z2[id]}`;
        if (subEl) subEl.innerText = `${m1Str}: ${z1[id]}`;
    });
}

function renderAgentQuartileCascadeHTML(agentBp, agentName, site) {
    const mesesRecentes = filterOptions.mes.slice(-3);
    if (mesesRecentes.length === 0) return '';

    const getAgentQForKpi = (kpiName, m) => {
        if (kpiName === 'NPS') {
            const rec = npsData.find(x => x.bp_agente === agentBp && x.mes === m);
            return rec ? rec.q_nps_m : '—';
        }
        const metricKey = kpiName === 'CORTE' ? 'corte' : (kpiName === 'RECHAMADA' ? 'rechamada' : 'transf');
        const rec = quartisData.find(x => x.bp_agente === agentBp && x.mes === m);
        return rec ? rec[`q_${metricKey}_m`] : '—';
    };

    return `
    <div class="p-3 bg-surface-deep rounded-xl my-2 shadow-inner overflow-x-auto">
        <div class="text-[11px] font-bold text-primary mb-2 uppercase flex items-center gap-2">
            <i class="fa-solid fa-layer-group"></i> Detalhamento de Quartis por KPI — <span class="text-white font-black">${agentName}</span> (${agentBp})
        </div>
        <table class="w-full text-center text-[11px] border-collapse whitespace-nowrap">
            <thead>
                <tr class="bg-card text-white">
                    <th class="p-2 text-left">BP</th>
                    <th class="p-2 text-left">Agente</th>
                    <th class="p-2 text-left">Site</th>
                    <th colspan="${mesesRecentes.length}" class="p-2 bg-amber-600/30 text-amber-300 font-black">CORTE</th>
                    <th colspan="${mesesRecentes.length}" class="p-2 bg-sky-600/30 text-sky-300 font-black">RECHAMADA</th>
                    <th colspan="${mesesRecentes.length}" class="p-2 bg-gray-600/30 text-gray-300 font-black">TRANSFERENCIA</th>
                    <th colspan="${mesesRecentes.length}" class="p-2 bg-emerald-600/30 text-emerald-300 font-black">NPS</th>
                </tr>
                <tr class="bg-background text-gray-400 text-[10px]">
                    <th class="p-1.5"></th>
                    <th class="p-1.5"></th>
                    <th class="p-1.5"></th>
                    ${mesesRecentes.map(m => `<th class="p-1.5">${m}</th>`).join('')}
                    ${mesesRecentes.map(m => `<th class="p-1.5">${m}</th>`).join('')}
                    ${mesesRecentes.map(m => `<th class="p-1.5">${m}</th>`).join('')}
                    ${mesesRecentes.map(m => `<th class="p-1.5">${m}</th>`).join('')}
                </tr>
            </thead>
            <tbody>
                <tr class="bg-card/50 hover:bg-card">
                    <td class="p-2 text-left text-gray-400 font-mono">${agentBp}</td>
                    <td class="p-2 text-left font-bold text-white">${agentName}</td>
                    <td class="p-2 text-left text-gray-300">${site}</td>
                    ${mesesRecentes.map(m => `<td class="p-2">${getQuartileBadge(getAgentQForKpi('CORTE', m))}</td>`).join('')}
                    ${mesesRecentes.map(m => `<td class="p-2">${getQuartileBadge(getAgentQForKpi('RECHAMADA', m))}</td>`).join('')}
                    ${mesesRecentes.map(m => `<td class="p-2">${getQuartileBadge(getAgentQForKpi('TRANSFERENCIA', m))}</td>`).join('')}
                    ${mesesRecentes.map(m => `<td class="p-2">${getQuartileBadge(getAgentQForKpi('NPS', m))}</td>`).join('')}
                </tr>
            </tbody>
        </table>
    </div>
    `;
}

function renderQuartisEZonasTabela() {
    if (activeTab !== 'NPS') return '';

    const filteredNpsCurrent = filterList(npsData);
    if (filteredNpsCurrent.length === 0) return '';

    const { m1, m2 } = getComparisonMonths(filteredNpsCurrent);
    const m1Data = filterList(npsData, m1);
    const m2Data = filterList(npsData, m2);

    const m1Str = m1.substring(0, 3).toUpperCase();
    const m2Str = m2.substring(0, 3).toUpperCase();

    const activeQuartis = selectedQuartisTabela.length > 0 ? selectedQuartisTabela : ['Q1', 'Q2', 'Q3', 'Q4'];

    const getQuartilesAndStats = (dataList) => {
        const agentMap = {};
        dataList.forEach(item => {
            const key = item.agente || item.bp_agente;
            if (!agentMap[key]) agentMap[key] = { d: 0, n: 0, p: 0, tot: 0 };
            agentMap[key].d += item.d;
            agentMap[key].n += item.n;
            agentMap[key].p += item.p;
            agentMap[key].tot += (item.d + item.n + item.p);
        });

        const agentScores = [];
        const agents = Object.keys(agentMap).map(k => {
            const ent = agentMap[k];
            const score = ent.tot > 0 ? Math.round(((ent.p - ent.d) / ent.tot) * 100) : 0;
            if (ent.tot > 0) agentScores.push(score);
            return { ...ent, score };
        }).filter(a => a.tot > 0);

        agents.sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return b.tot - a.tot;
        });

        const n = agents.length;
        const qSize = Math.ceil(n / 4);

        const calcQuartilVolumetric = (slice) => {
            const sumP = slice.reduce((acc, x) => acc + x.p, 0);
            const sumD = slice.reduce((acc, x) => acc + x.d, 0);
            const sumTot = slice.reduce((acc, x) => acc + x.tot, 0);
            return sumTot > 0 ? Math.round(((sumP - sumD) / sumTot) * 100) : 0;
        };

        const rawQMap = {
            Q1: calcQuartilVolumetric(agents.slice(0, qSize)),
            Q2: calcQuartilVolumetric(agents.slice(qSize, qSize * 2)),
            Q3: calcQuartilVolumetric(agents.slice(qSize * 2, qSize * 3)),
            Q4: calcQuartilVolumetric(agents.slice(qSize * 3))
        };

        const q1 = rawQMap.Q1;
        const q2 = rawQMap.Q2;
        const q3 = rawQMap.Q3;
        const q4 = rawQMap.Q4;

        const selectedSlices = [];
        if (activeQuartis.includes('Q1')) selectedSlices.push(...agents.slice(0, qSize));
        if (activeQuartis.includes('Q2')) selectedSlices.push(...agents.slice(qSize, qSize * 2));
        if (activeQuartis.includes('Q3')) selectedSlices.push(...agents.slice(qSize * 2, qSize * 3));
        if (activeQuartis.includes('Q4')) selectedSlices.push(...agents.slice(qSize * 3));

        const totalP = selectedSlices.reduce((acc, x) => acc + x.p, 0);
        const totalD = selectedSlices.reduce((acc, x) => acc + x.d, 0);
        const totalTot = selectedSlices.reduce((acc, x) => acc + x.tot, 0);
        const totalScore = totalTot > 0 ? Math.round(((totalP - totalD) / totalTot) * 100) : 0;

        const chosenQuartileVals = activeQuartis.map(qKey => rawQMap[qKey]).filter(v => typeof v === 'number');
        const amplitude = chosenQuartileVals.length > 0
            ? (Math.max(...chosenQuartileVals) - Math.min(...chosenQuartileVals))
            : 0;

        const meanQ = chosenQuartileVals.length > 0
            ? chosenQuartileVals.reduce((a, b) => a + b, 0) / chosenQuartileVals.length
            : 0;
        const denomSample = chosenQuartileVals.length > 1 ? chosenQuartileVals.length - 1 : 1;
        const varianceSample = chosenQuartileVals.length > 1
            ? chosenQuartileVals.reduce((a, b) => a + Math.pow(b - meanQ, 2), 0) / denomSample
            : 0;
        const stdDevQuartiles = Math.sqrt(varianceSample);

        const chosenAgentScores = selectedSlices.map(x => x.score);
        const meanAgents = chosenAgentScores.length > 0
            ? chosenAgentScores.reduce((a, b) => a + b, 0) / chosenAgentScores.length
            : 0;
        const variancePop = chosenAgentScores.length > 0
            ? chosenAgentScores.reduce((a, b) => a + Math.pow(b - meanAgents, 2), 0) / chosenAgentScores.length
            : 0;
        const stdDevPop = Math.sqrt(variancePop);
        const cvCalc = meanAgents !== 0 ? (stdDevPop / meanAgents) * 6 : 0;

        return {
            rawQMap,
            q1, q2, q3, q4,
            dispQ1: '—',
            dispQ2: q2 - q1,
            dispQ3: q3 - q1,
            dispQ4: q4 - q1,
            totalScore,
            amplitude,
            stdDevNum: stdDevQuartiles,
            stdDev: stdDevQuartiles.toFixed(1).replace('.', ','),
            cvNum: cvCalc,
            cv: cvCalc.toFixed(1).replace('.', ',')
        };
    };

    const qM1 = getQuartilesAndStats(m1Data);
    const qM2 = getQuartilesAndStats(m2Data);

    const allRowsQuartis = [
        { key: 'Q1', label: 'Q1', dotClass: 'bg-emerald-400', v1: qM1.q1, d1: qM1.dispQ1, v2: qM2.q1, d2: qM2.dispQ1, delta: qM2.q1 - qM1.q1 },
        { key: 'Q2', label: 'Q2', dotClass: 'bg-brand-indigo', v1: qM1.q2, d1: qM1.dispQ2, v2: qM2.q2, d2: qM2.dispQ2, delta: qM2.q2 - qM1.q2 },
        { key: 'Q3', label: 'Q3', dotClass: 'bg-amber-400', v1: qM1.q3, d1: qM1.dispQ3, v2: qM2.q3, d2: qM2.dispQ3, delta: qM2.q3 - qM1.q3 },
        { key: 'Q4', label: 'Q4', dotClass: 'bg-primary', v1: qM1.q4, d1: qM1.dispQ4, v2: qM2.q4, d2: qM2.dispQ4, delta: qM2.q4 - qM1.q4 }
    ];

    const rowsQuartis = allRowsQuartis.filter(r => activeQuartis.includes(r.key));

    const deltaTotal = qM2.totalScore - qM1.totalScore;
    const deltaAmp = qM2.amplitude - qM1.amplitude;
    const deltaStdNum = qM2.stdDevNum - qM1.stdDevNum;
    const deltaCvNum = qM2.cvNum - qM1.cvNum;

    const formatSignedInt = (val) => {
        if (typeof val !== 'number') return val;
        if (val > 0) return `+${val.toLocaleString('pt-BR')}`;
        return val.toLocaleString('pt-BR');
    };

    const formatSignedDecimal = (val) => {
        const rounded = Number(val.toFixed(1));
        const str = rounded.toFixed(1).replace('.', ',');
        if (rounded > 0) return `+${str}`;
        return str;
    };

    const deltaColorClass = (val) => {
        const rounded = Number(val.toFixed(1));
        if (rounded > 0) return 'text-emerald-400 font-extrabold';
        if (rounded < 0) return 'text-primary font-extrabold';
        return 'text-muted-foreground font-semibold';
    };

    const renderStatusPill = (delta) => {
        if (delta >= 0) {
            return `<span class="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-md font-bold text-[10px]">Evoluiu</span>`;
        }
        return `<span class="bg-primary/15 text-primary border border-primary/30 px-2.5 py-0.5 rounded-md font-bold text-[10px]">Involuiu</span>`;
    };

    const formatNum = (val) => (typeof val === 'number' ? val.toLocaleString('pt-BR') : val);

    const isAllSelected = activeQuartis.length === 4;

    return `
    <div class="flex flex-col gap-4 w-full">
        <div class="bg-card/70 border border-border rounded-xl overflow-hidden">
            <div class="bg-surface-hover/70 px-3.5 py-2.5 text-xs font-bold text-foreground flex items-center justify-between border-b border-border/60">
                <span class="flex items-center gap-2 uppercase tracking-wider">
                    <i class="fa-solid fa-layer-group text-primary-soft"></i>
                    <span>QUARTERIZAÇÃO &amp; DISPARIDADE</span>
                </span>
                <span class="text-primary-soft text-[10px] bg-surface-deep border border-border px-2.5 py-1 rounded-md font-black">${m1Str} vs ${m2Str}</span>
            </div>

            <div class="overflow-x-auto w-full">
                <table class="w-full text-center text-[11px] whitespace-nowrap border-collapse">
                    <thead>
                        <tr class="bg-card/90 border-b border-border/70 text-[10px]">
                            <td colspan="7" class="p-2 text-left">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <div class="flex flex-wrap items-center gap-1.5">
                                        <span class="font-extrabold uppercase tracking-wider text-muted-foreground mr-1">
                                            <i class="fa-solid fa-filter text-primary-soft mr-1"></i>Quartis:
                                        </span>
                                        ${['Q1', 'Q2', 'Q3', 'Q4'].map(qKey => {
                                            const checked = activeQuartis.includes(qKey);
                                            return `
                                            <label class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border cursor-pointer transition-colors select-none ${
                                                checked
                                                    ? 'bg-primary/15 border-primary/40 text-foreground font-bold'
                                                    : 'bg-surface-deep border-border/70 text-muted-foreground hover:text-foreground'
                                            }">
                                                <input
                                                    type="checkbox"
                                                    ${checked ? 'checked' : ''}
                                                    onchange="toggleQuartilTabelaFilter('${qKey}', false)"
                                                    class="accent-primary rounded cursor-pointer"
                                                />
                                                <span>${qKey}</span>
                                                <button
                                                    type="button"
                                                    onclick="event.preventDefault(); event.stopPropagation(); toggleQuartilTabelaFilter('${qKey}', true);"
                                                    title="Selecionar apenas ${qKey}"
                                                    class="text-[9px] px-1 py-0.2 rounded bg-background/80 hover:bg-primary/30 text-muted-foreground hover:text-foreground font-extrabold"
                                                >
                                                    só
                                                </button>
                                            </label>
                                            `;
                                        }).join('')}
                                    </div>
                                    ${!isAllSelected ? `
                                        <button
                                            type="button"
                                            onclick="resetQuartisTabelaFilter()"
                                            class="text-[10px] font-bold text-primary-soft hover:underline cursor-pointer"
                                        >
                                            Todos (Q1–Q4)
                                        </button>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                        <tr class="bg-surface-deep text-muted-foreground uppercase text-[10px] border-b border-border/70">
                            <th class="p-2.5 text-center">Quartil</th>
                            <th class="p-2.5 text-center">${m1Str}</th>
                            <th class="p-2.5 text-center">Disp.</th>
                            <th class="p-2.5 text-center font-extrabold text-foreground">${m2Str}</th>
                            <th class="p-2.5 text-center">Disp.</th>
                            <th class="p-2.5 text-center">&Delta; M0 vs M-1</th>
                            <th class="p-2.5 text-center">Status</th>
                        </tr>
                    </thead>

                    <tbody class="divide-y divide-border/40 text-foreground font-medium">
                        ${rowsQuartis.map(r => `
                        <tr class="hover:bg-surface-hover/40 transition-colors">
                            <td class="p-2.5 font-bold">
                                <div class="inline-flex items-center justify-center gap-2">
                                    <span class="w-2.5 h-2.5 rounded-full ${r.dotClass} inline-block shrink-0"></span>
                                    <span>${r.label}</span>
                                </div>
                            </td>
                            <td class="p-2.5 text-center text-muted-foreground">${formatNum(r.v1)}</td>
                            <td class="p-2.5 text-center text-muted-foreground">${formatNum(r.d1)}</td>
                            <td class="p-2.5 text-center font-extrabold text-foreground">${formatNum(r.v2)}</td>
                            <td class="p-2.5 text-center text-muted-foreground">${formatNum(r.d2)}</td>
                            <td class="p-2.5 text-center ${deltaColorClass(r.delta)}">${formatSignedInt(r.delta)}</td>
                            <td class="p-2.5 text-center">${renderStatusPill(r.delta)}</td>
                        </tr>
                        `).join('')}

                        <tr>
                            <td colspan="7" class="p-0 bg-primary h-1"></td>
                        </tr>

                        <tr class="bg-surface-deep/90 text-primary-soft uppercase text-[10px] font-extrabold border-b border-border/60">
                            <th class="p-2.5 text-center">Período</th>
                            <th class="p-2.5 text-center">Total (NPS)</th>
                            <th class="p-2.5 text-center">Amplitude</th>
                            <th class="p-2.5 text-center">Desvio Padrão</th>
                            <th class="p-2.5 text-center">C.V.</th>
                            <th class="p-2.5 text-center" colspan="2"></th>
                        </tr>

                        <tr class="hover:bg-surface-hover/40 transition-colors">
                            <td class="p-2.5 text-center text-[10px] font-bold uppercase text-muted-foreground">${m1Str}</td>
                            <td class="p-2.5 text-center font-bold text-foreground">${formatNum(qM1.totalScore)}</td>
                            <td class="p-2.5 text-center font-medium text-muted-foreground">${formatNum(qM1.amplitude)}</td>
                            <td class="p-2.5 text-center font-medium text-muted-foreground">${qM1.stdDev}</td>
                            <td class="p-2.5 text-center font-medium text-muted-foreground">${qM1.cv}</td>
                            <td class="p-2.5 text-center" colspan="2"></td>
                        </tr>

                        <tr class="bg-accent/40 hover:bg-surface-hover/50 transition-colors">
                            <td class="p-2.5 text-center text-[10px] font-extrabold uppercase text-foreground">${m2Str}</td>
                            <td class="p-2.5 text-center font-black text-foreground">${formatNum(qM2.totalScore)}</td>
                            <td class="p-2.5 text-center font-bold text-foreground">${formatNum(qM2.amplitude)}</td>
                            <td class="p-2.5 text-center font-bold text-foreground">${qM2.stdDev}</td>
                            <td class="p-2.5 text-center font-bold text-foreground">${qM2.cv}</td>
                            <td class="p-2.5 text-center" colspan="2"></td>
                        </tr>

                        <tr class="hover:bg-surface-hover/40 transition-colors border-t border-border/70">
                            <td class="p-2.5 text-center text-[10px] font-bold uppercase text-primary-soft">&Delta;</td>
                            <td class="p-2.5 text-center ${deltaColorClass(deltaTotal)}">${formatSignedInt(deltaTotal)}</td>
                            <td class="p-2.5 text-center ${deltaColorClass(deltaAmp)}">${formatSignedInt(deltaAmp)}</td>
                            <td class="p-2.5 text-center ${deltaColorClass(deltaStdNum)}">${formatSignedDecimal(deltaStdNum)}</td>
                            <td class="p-2.5 text-center ${deltaColorClass(deltaCvNum)}">${formatSignedDecimal(deltaCvNum)}</td>
                            <td class="p-2.5 text-center" colspan="2"></td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>
    `;
}

function renderMotivosTabela() {
    if (activeTab !== 'NPS') return '';

    const filteredNpsCurrent = filterList(npsData);
    if (filteredNpsCurrent.length === 0) return '';

    const { m1, m2 } = getComparisonMonths(filteredNpsCurrent);
    const m1Data = filterList(npsData, m1);
    const m2Data = filterList(npsData, m2);

    const allMotivos = [...new Set([...m1Data.map(m => m.motivo), ...m2Data.map(m => m.motivo)])];

    const m1Tot = m1Data.reduce((acc, curr) => acc + curr.d + curr.n + curr.p, 0);
    const m2Tot = m2Data.reduce((acc, curr) => acc + curr.d + curr.n + curr.p, 0);

    const tRows = allMotivos.map(mot => {
        const r1Data = m1Data.filter(m => m.motivo === mot);
        const r2Data = m2Data.filter(m => m.motivo === mot);

        const r1 = { d: r1Data.reduce((s, x) => s + x.d, 0), n: r1Data.reduce((s, x) => s + x.n, 0), p: r1Data.reduce((s, x) => s + x.p, 0) };
        const r2 = { d: r2Data.reduce((s, x) => s + x.d, 0), n: r2Data.reduce((s, x) => s + x.n, 0), p: r2Data.reduce((s, x) => s + x.p, 0) };

        const t1 = r1.d + r1.n + r1.p;
        const t2 = r2.d + r2.n + r2.p;

        if (t1 === 0 && t2 === 0) return null;

        const pct1 = m1Tot > 0 ? ((t1 / m1Tot) * 100) : 0;
        const pct2 = m2Tot > 0 ? ((t2 / m2Tot) * 100) : 0;
        const nps1 = t1 > 0 ? Math.round(((r1.p - r1.d) / t1) * 100) : 0;
        const nps2 = t2 > 0 ? Math.round(((r2.p - r2.d) / t2) * 100) : 0;
        const delta = nps2 - nps1;
        return { mot, t1, t2, pct1, pct2, nps1, nps2, delta };
    }).filter(x => x !== null);

    tRows.sort((a, b) => b.t2 - a.t2);

    const m1Str = m1.substring(0, 3).toUpperCase();
    const m2Str = m2.substring(0, 3).toUpperCase();

    return `
    <div class="bg-card/60 rounded-xl overflow-hidden h-fit w-full">
        <div class="bg-surface-hover p-3 text-xs font-bold text-primary flex items-center justify-between">
            <span class="flex items-center gap-2 uppercase tracking-wider"><i class="fa-solid fa-list-ul"></i> MOTIVOS DE CONTATO</span>
            <span class="text-gray-400 text-[10px] bg-background px-2 py-1 rounded-md font-black">${m1Str} vs ${m2Str}</span>
        </div>
        <div class="overflow-x-auto w-full">
            <table class="w-full text-left text-[11px] whitespace-nowrap">
                <thead class="bg-background text-gray-400 uppercase text-[10px]">
                    <tr>
                        <th class="p-3">Motivo</th>
                        <th class="p-3 text-right">Vol ${m1Str}</th>
                        <th class="p-3 text-right">Vol ${m2Str}</th>
                        <th class="p-3 text-right">% ${m1Str}</th>
                        <th class="p-3 text-right">% ${m2Str}</th>
                        <th class="p-3 text-right">NPS ${m1Str}</th>
                        <th class="p-3 text-right">NPS ${m2Str}</th>
                        <th class="p-3 text-right">Δ pts</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-border/30 text-white font-medium tabular-nums">
                    ${tRows.map(r => `
                    <tr class="hover:bg-background">
                        <td class="p-3 max-w-[200px] truncate" title="${r.mot}">${r.mot}</td>
                        <td class="p-3 text-right text-gray-300">${r.t1.toLocaleString('pt-BR')}</td>
                        <td class="p-3 text-right text-white font-bold">${r.t2.toLocaleString('pt-BR')}</td>
                        <td class="p-3 text-right text-gray-400">${r.pct1.toFixed(1).replace('.', ',')}%</td>
                        <td class="p-3 text-right text-highlight">${r.pct2.toFixed(1).replace('.', ',')}%</td>
                        <td class="p-3 text-right font-bold ${r.nps1 < 0 ? 'text-red-400' : 'text-success'}">${r.nps1}</td>
                        <td class="p-3 text-right font-bold ${r.nps2 < 0 ? 'text-red-400' : 'text-success'}">${r.nps2}</td>
                        <td class="p-3 text-right font-black ${r.delta > 0 ? 'text-green-400' : (r.delta < 0 ? 'text-red-400' : 'text-gray-500')}">
                            ${r.delta > 0 ? '+' + r.delta : r.delta}
                        </td>
                    </tr>
                    `).join('')}
                    ${tRows.length === 0 ? '<tr><td colspan="8" class="p-6 text-center text-gray-500">Nenhum dado encontrado para os filtros atuais.</td></tr>' : ''}
                </tbody>
            </table>
        </div>
    </div>
    `;
}

function getComparisonGroupKey() {
    const agentSearch = document.getElementById('agent-search-input') ? document.getElementById('agent-search-input').value.trim() : '';
    if (agentSearch !== '') return 'agente';
    if (selectedAgentBp || selectedAgentName) return 'agente';
    if (selectedFilters.supervisor.length > 0 || selectedSup) return 'agente';
    return 'sag';
}

function getOverallNpsForMonth(monthVal) {
    let dataScope = filterList(npsData, monthVal);
    if (selectedSup) {
        dataScope = dataScope.filter(f => f.supervisor === selectedSup);
    } else if (selectedAgentBp) {
        dataScope = dataScope.filter(f => f.bp_agente === selectedAgentBp);
    }

    const d = dataScope.reduce((a, b) => a + b.d, 0);
    const p = dataScope.reduce((a, b) => a + b.p, 0);
    const tot = dataScope.reduce((a, b) => a + b.d + b.n + b.p, 0);
    if (tot === 0) return '—';
    return Math.round(((p - d) / tot) * 100);
}

function renderTable() {
    renderBreadcrumb();
    updateBestMonthGoal();
    renderHeaderEfficiencyZones();

    if (activeTab !== 'NPS' || currentView === 'COMPARATIVO') {
        window.dispatchEvent(new CustomEvent('painel:nps-snapshot', {
            detail: { activeTab, currentView, kpiZones: null, sagRows: [] }
        }));
    }

    if (isInsightsOpen) {
        generateAndRenderInsights();
    }

    const mainArea = document.getElementById('main-content-area');
    if (!mainArea) return;

    if (currentView === 'COMPARATIVO') {
        const monthText = `${compSelectedMonths.length} Mês(es) Selecionado(s)`;

        mainArea.innerHTML = `
            <div class="flex flex-col gap-4 overflow-hidden">
                <div class="flex flex-wrap items-center justify-between gap-4 bg-background p-3 rounded-xl">
                    <div class="flex items-center gap-3">
                        <span class="text-xs font-bold text-gray-400 uppercase">Selecionar Meses para Comparação:</span>
                        <div class="relative dropdown-wrapper">
                            <button id="btn-comp-dropdown" onclick="toggleCompMonthDropdown(event)" class="bg-card text-primary font-bold text-xs rounded-xl p-2 min-w-[180px] text-left flex justify-between items-center">
                                <span class="truncate">${monthText}</span>
                                <i class="fa-solid fa-chevron-down text-[10px] text-gray-500"></i>
                            </button>
                            <div id="comp-month-dropdown" class="${compDropdownOpen ? '' : 'hidden'} absolute top-12 left-0 w-56 bg-card rounded-xl shadow-2xl z-50 p-2 flex flex-col gap-1 max-h-72" onclick="event.stopPropagation()">
                                <div class="flex justify-between pb-1.5 text-[10px] text-gray-400 font-bold mb-1">
                                    <button onclick="clearCompMonths()" class="hover:text-red-400">Limpar</button>
                                    <button onclick="closeCompDropdown()" class="hover:text-primary">Fechar</button>
                                </div>
                                <div class="overflow-y-auto flex-1 flex flex-col gap-1">
                                    ${filterOptions.mes.map(m => `
                                        <label class="flex items-center gap-2 p-1.5 hover:bg-background rounded-lg cursor-pointer text-xs select-none">
                                            <input type="checkbox" onchange="toggleCompMonth('${m}')" ${compSelectedMonths.includes(m) ? 'checked' : ''} class="accent-primary rounded cursor-pointer">
                                            <span>${m}</span>
                                        </label>
                                    `).join('')}
                                </div>
                            </div>
                        </div>
                    </div>

                    <button onclick="goBackPanel()" class="text-xs bg-secondary hover:bg-surface-hover text-white px-3 py-1.5 rounded-lg font-bold">
                        <i class="fa-solid fa-arrow-left text-[10px]"></i> Voltar
                    </button>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-${Math.min(compSelectedMonths.length, 3)} gap-4 overflow-x-auto">
                    ${compSelectedMonths.map(m => {
                        const overallNps = getOverallNpsForMonth(m);
                        let badgeClass = "text-primary bg-primary/10";
                        if (typeof overallNps === 'number' && overallNps < 0) badgeClass = "text-red-400 bg-red-500/10";

                        return `
                            <div class="bg-background p-4 rounded-xl overflow-x-auto w-full">
                                <div class="flex items-center justify-between mb-3 pb-2">
                                    <h4 class="text-xs font-bold text-primary uppercase flex items-center gap-1.5">
                                        <i class="fa-regular fa-calendar-check"></i> PERÍODO: ${m}
                                    </h4>
                                    <span class="text-[11px] font-black px-2 py-0.5 rounded-md ${badgeClass}">
                                        NPS Geral: ${overallNps}${typeof overallNps === 'number' ? ' pts' : ''}
                                    </span>
                                </div>
                                ${getInteractiveTableHTMLForMonth(m)}
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
        return;
    }

    const hasSemanaSelected = selectedSemanas.length > 0;
    const btnLimparSemana = hasSemanaSelected ?
        `<button onclick="limparSemanaGrafico()" class="bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] px-2.5 py-1 rounded-lg font-bold transition-all flex items-center gap-1"><i class="fa-solid fa-xmark"></i> Limpar Semanas (${selectedSemanas.length})</button>` : '';

    const preFiltersButtons = [
        { id: 'SP_HOME', label: 'SP HOME' },
        { id: 'SP_PRESENCIAL', label: 'SP PRESENCIAL' },
        { id: 'SP_VOZ', label: 'SP VOZ' },
        { id: 'SP_NO_VOZ', label: 'SP NO VOZ' },
        { id: 'SSA_HOME', label: 'SSA HOME' },
        { id: 'SSA_PRESENCIAL', label: 'SSA PRESENCIAL' },
        { id: 'SSA_VOZ', label: 'SSA VOZ' },
        { id: 'SSA_NO_VOZ', label: 'SSA NO VOZ' }
    ].map(item => {
        const isActive = activePreFilter === item.id;
        const bgClass = isActive
            ? 'bg-primary text-primary-foreground font-extrabold shadow-lg shadow-primary/20 scale-105'
            : 'bg-card text-gray-300 hover:bg-secondary hover:text-white';
        return `<button onclick="applyPreFilter('${item.id}')" class="text-[11px] px-3 py-1.5 rounded-lg transition-all duration-200 flex items-center gap-1.5 ${bgClass}">${isActive ? '<i class="fa-solid fa-check text-xs"></i>' : ''}${item.label}</button>`;
    }).join('');

    const preFiltersSection = `
        <div class="bg-background/70 p-3 rounded-xl flex flex-wrap items-center gap-2 mb-2">
            <span class="text-[11px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5 mr-2">
                <i class="fa-solid fa-filter text-primary"></i> Pré-Filtros:
            </span>
            ${preFiltersButtons}
            ${activePreFilter ? `<button onclick="applyPreFilter(null)" class="text-[10px] text-red-400 hover:text-red-300 underline ml-auto font-bold flex items-center gap-1"><i class="fa-solid fa-xmark"></i> Limpar Pré-Filtro</button>` : ''}
        </div>
    `;

    const weeklyChartSection = `
        ${preFiltersSection}
        ${activeTab === 'NPS' ? `
        <div class="p-2 flex flex-col gap-3 relative z-10">
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-2.5">
                    <span class="inline-block w-3 h-0.5 rounded-full bg-[#ff6f59]"></span>
                    <h4 class="text-xs font-extrabold text-foreground tracking-wide">
                        Evolução por Semana do Ano (NPS)
                    </h4>
                    <span class="hidden sm:inline text-[11px] text-muted-foreground">
                        · Passe o mouse para comparar ou clique no tooltip para travar nos dias da semana
                    </span>
                </div>
                ${btnLimparSemana}
            </div>
            <div class="relative h-64 w-full z-10">
                <canvas id="weeklyChartCanvas"></canvas>
                <div id="weekly-chart-tooltip" class="hidden pointer-events-none absolute z-50 min-w-[235px] rounded-xl bg-popover p-3 text-[11px] shadow-xl backdrop-blur-xl transition-all duration-150"></div>
            </div>
        </div>
        ` : ''}
    `;

    const belowFiltersGrid = document.getElementById('below-filters-tables-grid');
    if (belowFiltersGrid) {
        belowFiltersGrid.innerHTML = (activeTab === 'NPS' && currentView === 'SAG') ? `
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                ${renderQuartisEZonasTabela()}
                ${renderMotivosTabela()}
            </div>
        ` : '';
    }

    const analiseColunasSection = `
        ${activeTab === 'NPS' ? `
        <div id="analise-colunas-container" class="${isAnaliseOpen ? '' : 'hidden'} p-3 rounded-xl border border-border/70 bg-surface-deep/55 flex flex-col gap-3 relative z-10">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <i class="fa-solid fa-chart-column text-primary-soft text-xs"></i>
                    <h4 id="analise-colunas-title" class="text-xs font-extrabold text-foreground tracking-wide">
                        Comparativo NPS por Recorte
                    </h4>
                </div>
                <button type="button" onclick="toggleAnaliseAccordion()" class="text-[10px] font-bold text-muted-foreground hover:text-foreground cursor-pointer">
                    Fechar
                </button>
            </div>
            <div class="relative h-64 w-full">
                <canvas id="analiseColumnsCanvas"></canvas>
            </div>
        </div>
        ` : ''}
    `;

    mainArea.innerHTML = `
        <div class="flex flex-col gap-5 overflow-hidden relative z-10">
            ${weeklyChartSection}
            ${analiseColunasSection}

            <div id="react-sag-table-mount"></div>
            <div id="legacy-sag-table-wrapper" class="overflow-x-auto w-full rounded-xl bg-background/60 relative z-10">
                <table class="w-full text-left text-sm whitespace-nowrap min-w-full">
                    <thead class="bg-card/80 text-gray-400 uppercase text-xs tracking-wider" id="table-head"></thead>
                    <tbody id="table-body" class="divide-y divide-border/30"></tbody>
                    <tfoot id="table-foot" class="bg-card/80 font-bold"></tfoot>
                </table>
            </div>
        </div>
    `;

    const thead = document.getElementById('table-head');
    const tbody = document.getElementById('table-body');
    const tfoot = document.getElementById('table-foot');

    if (activeTab === 'NPS') {
        const filtered = filterList(npsData);
        let latestSagRows = [];
        document.getElementById('kpi-label').innerText = `NPS GERAL (FILTRADO)`;

        if (currentView === 'SAG') {
            thead.innerHTML = `
                <tr>
                    ${getSortHeaderHTML('name', 'SAG')}
                    ${getSortHeaderHTML('d', 'Detratores')}
                    ${getSortHeaderHTML('n', 'Neutros')}
                    ${getSortHeaderHTML('p', 'Promotores')}
                    ${getSortHeaderHTML('tot', 'Total')}
                    ${getSortHeaderHTML('score', 'Score NPS')}
                </tr>
            `;

            const sags = [...new Set(filtered.map(f => f.sag))];
            let sagCalculated = sags.map(sag => {
                const data = filtered.filter(f => f.sag === sag);
                const d = data.reduce((a, b) => a + b.d, 0), n = data.reduce((a, b) => a + b.n, 0), p = data.reduce((a, b) => a + b.p, 0);
                const tot = d + n + p;
                const score = tot > 0 ? Math.round(((p - d) / tot) * 100) : 0;
                return { sag, d, n, p, tot, score };
            });

            sagCalculated = sortList(sagCalculated, 'sag');
            latestSagRows = sagCalculated.map(item => ({
                sag: item.sag,
                detratores: item.d,
                neutros: item.n,
                promotores: item.p,
                total: item.tot,
                scoreNps: item.score
            }));

            tbody.innerHTML = sagCalculated.map(item => `
                <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openSagModal('${item.sag}')">
                    <td class="p-3 font-bold text-white flex items-center justify-between">
                        <span>${item.sag}</span>
                        <i class="fa-solid fa-ellipsis-vertical text-gray-500 group-hover:text-primary pr-2"></i>
                    </td>
                    <td class="p-3 text-center text-red-400 font-medium">${item.d.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center text-yellow-400 font-medium">${item.n.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center text-green-400 font-medium">${item.p.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center text-gray-300 font-bold">${item.tot.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center">${getNpsBadgeHTML(item.score)}</td>
                </tr>
            `).join('') || `<tr><td colSpan="6" class="p-8 text-center text-gray-500">Nenhum registro.</td></tr>`;

        } else if (currentView === 'SUPERVISORES') {
            thead.innerHTML = `
                <tr>
                    ${getSortHeaderHTML('name', `Supervisor (SAG: ${targetSag})`)}
                    ${getSortHeaderHTML('d', 'Detratores')}
                    ${getSortHeaderHTML('n', 'Neutros')}
                    ${getSortHeaderHTML('p', 'Promotores')}
                    ${getSortHeaderHTML('tot', 'Total')}
                    ${getSortHeaderHTML('score', 'Score NPS')}
                </tr>
            `;

            const sagData = filtered.filter(f => f.sag === targetSag);
            const sups = [...new Set(sagData.map(f => f.supervisor))];
            let supsCalculated = sups.map(sup => {
                const supData = sagData.filter(f => f.supervisor === sup);
                const d = supData.reduce((a, b) => a + b.d, 0), n = supData.reduce((a, b) => a + b.n, 0), p = supData.reduce((a, b) => a + b.p, 0);
                const tot = d + n + p;
                const score = tot > 0 ? Math.round(((p - d) / tot) * 100) : 0;
                return { sup, d, n, p, tot, score };
            });

            supsCalculated = sortList(supsCalculated, 'sup');

            tbody.innerHTML = supsCalculated.map(item => `
                <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openSupervisorModal('${item.sup}', event)">
                    <td class="p-3 font-bold text-white flex items-center justify-between">
                        <span class="flex items-center gap-2">
                            <i class="fa-solid fa-user-tie text-primary"></i> ${item.sup}
                        </span>
                        <i class="fa-solid fa-code-compare text-gray-500 group-hover:text-primary text-xs pr-2"></i>
                    </td>
                    <td class="p-3 text-center text-red-400 font-medium">${item.d.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center text-yellow-400 font-medium">${item.n.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center text-green-400 font-medium">${item.p.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center text-gray-300 font-bold">${item.tot.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center">${getNpsBadgeHTML(item.score)}</td>
                </tr>
            `).join('') || `<tr><td colSpan="6" class="p-8 text-center text-gray-500">Nenhum supervisor encontrado.</td></tr>`;

        } else if (currentView === 'AGENTES_GERAL' || currentView === 'AGENTE_SINGLE') {
            thead.innerHTML = `
                <tr>
                    ${getSortHeaderHTML('name', 'Agente (Clique para Opções)')}
                    ${getSortHeaderHTML('d', 'Detratores')}
                    ${getSortHeaderHTML('n', 'Neutros')}
                    ${getSortHeaderHTML('p', 'Promotores')}
                    ${getSortHeaderHTML('tot', 'Total')}
                    ${getSortHeaderHTML('score', 'Score NPS')}
                </tr>
            `;

            let agDataScope = filtered.filter(f => f.sag === targetSag);
            if (currentView === 'AGENTE_SINGLE') agDataScope = agDataScope.filter(f => f.supervisor === selectedSup);

            const ags = [...new Set(agDataScope.map(f => f.agente))];
            let agCalculated = ags.map(ag => {
                const agData = agDataScope.filter(f => f.agente === ag);
                const d = agData.reduce((a, b) => a + b.d, 0), n = agData.reduce((a, b) => a + b.n, 0), p = agData.reduce((a, b) => a + b.p, 0);
                const tot = d + n + p;
                const score = tot > 0 ? Math.round(((p - d) / tot) * 100) : 0;
                const bp = agData[0] ? agData[0].bp_agente : '';
                const site = agData[0] ? agData[0].site : 'N/A';
                return { ag, bp, site, d, n, p, tot, score };
            });

            agCalculated = sortList(agCalculated, 'ag');

            let rowsHtml = "";
            agCalculated.forEach(item => {
                const isExpanded = expandedAgentBp === item.bp;
                rowsHtml += `
                    <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openAgentModal('${item.bp}', '${item.ag}', event)">
                        <td class="p-3 text-white font-bold flex items-center justify-between">
                            <span class="flex items-center gap-2">
                                <i class="fa-solid ${isExpanded ? 'fa-chevron-down text-primary' : 'fa-user-gear text-gray-500 group-hover:text-primary'} text-xs"></i>
                                ${item.ag} <span class="text-xs text-gray-400 font-normal">(${item.bp})</span>
                            </span>
                            <span class="text-[10px] text-gray-500 bg-background px-2 py-0.5 rounded">${item.site}</span>
                        </td>
                        <td class="p-3 text-center text-red-400 font-medium">${item.d.toLocaleString('pt-BR')}</td>
                        <td class="p-3 text-center text-yellow-400 font-medium">${item.n.toLocaleString('pt-BR')}</td>
                        <td class="p-3 text-center text-green-400 font-medium">${item.p.toLocaleString('pt-BR')}</td>
                        <td class="p-3 text-center text-gray-300 font-bold">${item.tot.toLocaleString('pt-BR')}</td>
                        <td class="p-3 text-center">${getNpsBadgeHTML(item.score)}</td>
                    </tr>
                `;

                if (isExpanded) {
                    rowsHtml += `
                        <tr>
                            <td colspan="6" class="p-0 bg-surface-deep">
                                ${renderAgentQuartileCascadeHTML(item.bp, item.ag, item.site)}
                            </td>
                        </tr>
                    `;
                }
            });

            tbody.innerHTML = rowsHtml || `<tr><td colSpan="6" class="p-8 text-center text-gray-500">Nenhum agente encontrado.</td></tr>`;
        }

        const sumD = filtered.reduce((a, b) => a + b.d, 0), sumN = filtered.reduce((a, b) => a + b.n, 0), sumP = filtered.reduce((a, b) => a + b.p, 0);
        const sumTotal = sumD + sumN + sumP;
        const totalScore = sumTotal > 0 ? Math.round(((sumP - sumD) / sumTotal) * 100) : 0;

        tfoot.innerHTML = `
            <tr class="bg-card text-white">
                <td class="p-3 uppercase font-black text-primary flex items-center gap-2">
                    <i class="fa-solid fa-calculator"></i> TOTAL GERAL
                </td>
                <td class="p-3 text-center text-red-400 font-black">${sumD.toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center text-yellow-400 font-black">${sumN.toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center text-green-400 font-black">${sumP.toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center text-white font-black">${sumTotal.toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center">${getNpsBadgeHTML(totalScore)}</td>
            </tr>
        `;

        const kpiScoreEl = document.getElementById('kpi-total-score');
        if (kpiScoreEl) {
            kpiScoreEl.className = totalScore < 0 ? "text-2xl font-black text-red-400 tracking-tight leading-none" : "text-2xl font-black text-success tracking-tight leading-none";
            kpiScoreEl.innerText = `${totalScore} pts`;
        }

        window.dispatchEvent(new CustomEvent('painel:nps-snapshot', {
            detail: {
                activeTab,
                currentView,
                kpiZones: latestHeaderZonesMeta ? {
                    npsScore: totalScore,
                    sampleCount: sumTotal,
                    m1Label: latestHeaderZonesMeta.m1Str,
                    m2Label: latestHeaderZonesMeta.m2Str,
                    deltaVsQuarter: latestHeaderZonesMeta.m2Nps - latestHeaderZonesMeta.m1Nps,
                    deltaLabel: `${latestHeaderZonesMeta.m2Nps - latestHeaderZonesMeta.m1Nps >= 0 ? '+' : ''}${latestHeaderZonesMeta.m2Nps - latestHeaderZonesMeta.m1Nps} pts (${latestHeaderZonesMeta.m2Str} ${latestHeaderZonesMeta.m2Nps} vs ${latestHeaderZonesMeta.m1Str} ${latestHeaderZonesMeta.m1Nps})`,
                    periodLabel: `Recorte ativo · ${latestHeaderZonesMeta.m1Str} vs ${latestHeaderZonesMeta.m2Str}`,
                    recordMonthLabel: latestBestMonthMeta.label,
                    recordScore: latestBestMonthMeta.score,
                    zones: latestHeaderZonesMeta.zones
                } : null,
                sagRows: latestSagRows
            }
        }));

        setTimeout(renderWeeklyChart, 50);
        if (isAnaliseOpen) {
            setTimeout(renderAnaliseColunasChart, 70);
        }

    } else if (activeTab === 'FCR') {
        const filtered = filterList(fcrData);
        document.getElementById('kpi-label').innerText = `FCR GERAL (FILTRADO)`;
        const fcrPct = (sim, nao) => (sim + nao) > 0 ? Number(((sim / (sim + nao)) * 100).toFixed(2)) : 0;
        const fcrClass = (v) => v >= 70 ? 'text-success' : (v >= 50 ? 'text-amber-300' : 'text-red-400');
        const group = (list, key) => [...new Set(list.map(f => f[key]))].map(name => {
            const rows = list.filter(f => f[key] === name);
            const sim = rows.reduce((a, b) => a + (b.sim || 0), 0);
            const nao = rows.reduce((a, b) => a + (b.nao || 0), 0);
            return { name, sim, nao, tot: sim + nao, score: fcrPct(sim, nao), bp: rows[0] ? rows[0].bp_agente : '', site: rows[0] ? rows[0].site : 'N/A' };
        });
        const header = (label) => `
            <tr>
                ${getSortHeaderHTML('name', label)}
                ${getSortHeaderHTML('sim', 'Resolvidos (Sim)')}
                ${getSortHeaderHTML('nao', 'Não resolvidos')}
                ${getSortHeaderHTML('tot', 'Total')}
                ${getSortHeaderHTML('score', '% FCR')}
            </tr>`;
        const cells = (item) => `
            <td class="p-3 text-center text-green-400 font-medium">${item.sim.toLocaleString('pt-BR')}</td>
            <td class="p-3 text-center text-red-400 font-medium">${item.nao.toLocaleString('pt-BR')}</td>
            <td class="p-3 text-center text-gray-300 font-bold">${item.tot.toLocaleString('pt-BR')}</td>
            <td class="p-3 text-center font-black ${fcrClass(item.score)}">${item.score}%</td>`;

        if (currentView === 'SAG') {
            thead.innerHTML = header('SAG');
            const list = sortList(group(filtered, 'sag'), 'name');
            tbody.innerHTML = list.map(item => `
                <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openSagModal('${item.name}')">
                    <td class="p-3 font-bold text-white flex items-center justify-between">
                        <span>${item.name}</span>
                        <i class="fa-solid fa-ellipsis-vertical text-gray-500 group-hover:text-primary pr-2"></i>
                    </td>
                    ${cells(item)}
                </tr>`).join('') || `<tr><td colSpan="5" class="p-8 text-center text-gray-500">Nenhum registro.</td></tr>`;
        } else if (currentView === 'SUPERVISORES') {
            thead.innerHTML = header(`Supervisor da SAG: ${targetSag}`);
            const list = sortList(group(filtered.filter(f => f.sag === targetSag), 'supervisor'), 'name');
            tbody.innerHTML = list.map(item => `
                <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openSupervisorModal('${item.name}', event)">
                    <td class="p-3 font-bold text-white flex items-center justify-between">
                        <span class="flex items-center gap-2"><i class="fa-solid fa-user-tie text-primary"></i> ${item.name}</span>
                        <i class="fa-solid fa-code-compare text-gray-500 group-hover:text-primary text-xs pr-2"></i>
                    </td>
                    ${cells(item)}
                </tr>`).join('') || `<tr><td colSpan="5" class="p-8 text-center text-gray-500">Nenhum supervisor encontrado.</td></tr>`;
        } else {
            thead.innerHTML = header('Agente (Clique para Opções)');
            let scope = filtered.filter(f => f.sag === targetSag);
            if (currentView === 'AGENTE_SINGLE') scope = scope.filter(f => f.supervisor === selectedSup);
            const list = sortList(group(scope, 'agente'), 'name');
            tbody.innerHTML = list.map(item => `
                <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openAgentModal('${item.bp}', '${item.name}', event)">
                    <td class="p-3 text-white font-bold flex items-center justify-between">
                        <span class="flex items-center gap-2"><i class="fa-solid fa-user-gear text-gray-500 group-hover:text-primary text-xs"></i> ${item.name} <span class="text-xs text-gray-400 font-normal">(${item.bp})</span></span>
                        <span class="text-[10px] text-gray-500 bg-background px-2 py-0.5 rounded">${item.site}</span>
                    </td>
                    ${cells(item)}
                </tr>`).join('') || `<tr><td colSpan="5" class="p-8 text-center text-gray-500">Nenhum agente encontrado.</td></tr>`;
        }

        const simG = filtered.reduce((a, b) => a + (b.sim || 0), 0);
        const naoG = filtered.reduce((a, b) => a + (b.nao || 0), 0);
        const pctG = fcrPct(simG, naoG);
        tfoot.innerHTML = `
            <tr class="bg-card text-white">
                <td class="p-3 uppercase font-black text-primary flex items-center gap-2"><i class="fa-solid fa-calculator"></i> TOTAL GERAL</td>
                <td class="p-3 text-center text-green-400 font-black">${simG.toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center text-red-400 font-black">${naoG.toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center text-gray-300 font-black">${(simG + naoG).toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center font-black ${fcrClass(pctG)}">${pctG}%</td>
            </tr>`;
        const kpiScoreEl = document.getElementById('kpi-total-score');
        if (kpiScoreEl) {
            kpiScoreEl.className = `text-2xl font-black ${fcrClass(pctG)} tracking-tight leading-none`;
            kpiScoreEl.innerText = `${pctG}%`;
        }

    } else if (['Corte', 'Rechamada', 'Transferencia'].includes(activeTab)) {
        const filtered = filterList(quartisData);
        const metricKey = activeTab === 'Corte' ? 'corte' : (activeTab === 'Rechamada' ? 'rechamada' : 'transf');

        document.getElementById('kpi-label').innerText = `% ${activeTab} GERAL (FILTRADO)`;

        if (currentView === 'SAG') {
            thead.innerHTML = `
                <tr>
                    ${getSortHeaderHTML('name', 'SAG')}
                    ${getSortHeaderHTML('sumQtd', 'Ocorrências')}
                    ${getSortHeaderHTML('sumTot', 'Total Chamadas')}
                    ${getSortHeaderHTML('score', `% ${activeTab}`)}
                </tr>
            `;

            const sags = [...new Set(filtered.map(f => f.sag))];
            let sagCalculated = sags.map(sag => {
                const data = filtered.filter(f => f.sag === sag);
                const sumQtd = data.reduce((a, b) => a + b[metricKey + '_qtd'], 0);
                const sumTot = data.reduce((a, b) => a + b.total_chamadas, 0);
                const score = sumTot > 0 ? Number(((sumQtd / sumTot) * 100).toFixed(2)) : 0;
                return { sag, sumQtd, sumTot, score };
            });

            sagCalculated = sortList(sagCalculated, 'sag');

            tbody.innerHTML = sagCalculated.map(item => `
                <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openSagModal('${item.sag}')">
                    <td class="p-3 font-bold text-white flex items-center justify-between">
                        <span>${item.sag}</span>
                        <i class="fa-solid fa-ellipsis-vertical text-gray-500 group-hover:text-primary pr-2"></i>
                    </td>
                    <td class="p-3 text-center text-red-400 font-medium">${item.sumQtd.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center text-gray-300 font-bold">${item.sumTot.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center font-black text-highlight">${item.score}%</td>
                </tr>
            `).join('') || `<tr><td colSpan="4" class="p-8 text-center text-gray-500">Nenhum registro.</td></tr>`;

        } else if (currentView === 'SUPERVISORES') {
            thead.innerHTML = `
                <tr>
                    ${getSortHeaderHTML('name', `Supervisor da SAG: ${targetSag}`)}
                    ${getSortHeaderHTML('supQtd', 'Ocorrências')}
                    ${getSortHeaderHTML('supTot', 'Total Chamadas')}
                    ${getSortHeaderHTML('score', `% ${activeTab}`)}
                </tr>
            `;

            const sagData = filtered.filter(f => f.sag === targetSag);
            const sups = [...new Set(sagData.map(f => f.supervisor))];
            let supsCalculated = sups.map(sup => {
                const supData = sagData.filter(f => f.supervisor === sup);
                const supQtd = supData.reduce((a, b) => a + b[metricKey + '_qtd'], 0);
                const supTot = supData.reduce((a, b) => a + b.total_chamadas, 0);
                const score = supTot > 0 ? Number(((supQtd / supTot) * 100).toFixed(2)) : 0;
                return { sup, supQtd, supTot, score };
            });

            supsCalculated = sortList(supsCalculated, 'sup');

            tbody.innerHTML = supsCalculated.map(item => `
                <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openSupervisorModal('${item.sup}', event)">
                    <td class="p-3 font-bold text-white flex items-center justify-between">
                        <span class="flex items-center gap-2">
                            <i class="fa-solid fa-user-tie text-primary"></i> ${item.sup}
                        </span>
                        <i class="fa-solid fa-code-compare text-gray-500 group-hover:text-primary text-xs pr-2"></i>
                    </td>
                    <td class="p-3 text-center text-red-400 font-medium">${item.supQtd.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center text-gray-300 font-bold">${item.supTot.toLocaleString('pt-BR')}</td>
                    <td class="p-3 text-center font-black text-highlight">${item.score}%</td>
                </tr>
            `).join('') || `<tr><td colSpan="4" class="p-8 text-center text-gray-500">Nenhum supervisor encontrado.</td></tr>`;

        } else if (currentView === 'AGENTES_GERAL' || currentView === 'AGENTE_SINGLE') {
            thead.innerHTML = `
                <tr>
                    ${getSortHeaderHTML('name', 'Agente (Clique para Opções)')}
                    ${getSortHeaderHTML('agQtd', 'Ocorrências')}
                    ${getSortHeaderHTML('agTot', 'Total Chamadas')}
                    ${getSortHeaderHTML('score', `% ${activeTab}`)}
                    <th class="p-3.5 text-center rounded-tr-xl">Quartil Mensal</th>
                </tr>
            `;

            let agDataScope = filtered.filter(f => f.sag === targetSag);
            if (currentView === 'AGENTE_SINGLE') agDataScope = agDataScope.filter(f => f.supervisor === selectedSup);

            const ags = [...new Set(agDataScope.map(f => f.agente))];
            let agCalculated = ags.map(ag => {
                const agData = agDataScope.filter(f => f.agente === ag);
                const agQtd = agData.reduce((a, b) => a + b[metricKey + '_qtd'], 0);
                const agTot = agData.reduce((a, b) => a + b.total_chamadas, 0);
                const score = agTot > 0 ? Number(((agQtd / agTot) * 100).toFixed(2)) : 0;
                const qVal = agData[0] ? agData[0][`q_${metricKey}_m`] : 'Q4';
                const bp = agData[0] ? agData[0].bp_agente : '';
                const site = agData[0] ? agData[0].site : 'N/A';
                return { ag, bp, site, agQtd, agTot, score, qVal };
            });

            agCalculated = sortList(agCalculated, 'ag');

            let rowsHtml = "";
            agCalculated.forEach(item => {
                const isExpanded = expandedAgentBp === item.bp;
                let qBadge = "bg-green-500/10 text-green-400";
                if (item.qVal === 'Q4') qBadge = "bg-red-500/10 text-red-400";
                else if (item.qVal === 'Q3') qBadge = "bg-yellow-500/10 text-yellow-400";

                rowsHtml += `
                    <tr class="hover:bg-card cursor-pointer transition-colors group" onclick="openAgentModal('${item.bp}', '${item.ag}', event)">
                        <td class="p-3 text-white font-bold flex items-center justify-between">
                            <span class="flex items-center gap-2">
                                <i class="fa-solid ${isExpanded ? 'fa-chevron-down text-primary' : 'fa-user-gear text-gray-500 group-hover:text-primary'} text-xs"></i>
                                ${item.ag} <span class="text-xs text-gray-400 font-normal">(${item.bp})</span>
                            </span>
                            <span class="text-[10px] text-gray-500 bg-background px-2 py-0.5 rounded">${item.site}</span>
                        </td>
                        <td class="p-3 text-center text-red-400 font-medium">${item.agQtd.toLocaleString('pt-BR')}</td>
                        <td class="p-3 text-center text-gray-300 font-bold">${item.agTot.toLocaleString('pt-BR')}</td>
                        <td class="p-3 text-center font-black text-highlight">${item.score}%</td>
                        <td class="p-3 text-center"><span class="px-2.5 py-1 rounded-md text-xs font-black ${qBadge}">${item.qVal}</span></td>
                    </tr>
                `;

                if (isExpanded) {
                    rowsHtml += `
                        <tr>
                            <td colspan="5" class="p-0 bg-surface-deep">
                                ${renderAgentQuartileCascadeHTML(item.bp, item.ag, item.site)}
                            </td>
                        </tr>
                    `;
                }
            });

            tbody.innerHTML = rowsHtml || `<tr><td colSpan="5" class="p-8 text-center text-gray-500">Nenhum agente encontrado.</td></tr>`;
        }

        const sumQtdG = filtered.reduce((a, b) => a + b[metricKey + '_qtd'], 0);
        const sumTotG = filtered.reduce((a, b) => a + b.total_chamadas, 0);
        const totalPctG = sumTotG > 0 ? ((sumQtdG / sumTotG) * 100).toFixed(2) : "0.00";

        tfoot.innerHTML = `
            <tr class="bg-card text-white">
                <td class="p-3 uppercase font-black text-primary flex items-center gap-2">
                    <i class="fa-solid fa-calculator"></i> TOTAL GERAL
                </td>
                <td class="p-3 text-center text-red-400 font-black">${sumQtdG.toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center text-gray-300 font-black">${sumTotG.toLocaleString('pt-BR')}</td>
                <td class="p-3 text-center font-black text-highlight">${totalPctG}%</td>
                ${currentView.includes('AGENTE') ? '<td></td>' : ''}
            </tr>
        `;

        const kpiScoreEl = document.getElementById('kpi-total-score');
        if (kpiScoreEl) {
            kpiScoreEl.className = "text-2xl font-black text-highlight tracking-tight leading-none";
            kpiScoreEl.innerText = `${totalPctG}%`;
        }
    } else {
        document.getElementById('kpi-label').innerText = `${activeTab.toUpperCase()} GERAL (FILTRADO)`;
        const kpiScoreEl = document.getElementById('kpi-total-score');
        if (kpiScoreEl) {
            kpiScoreEl.className = "text-2xl font-black text-muted-foreground tracking-tight leading-none";
            kpiScoreEl.innerText = '—';
        }
        mainArea.innerHTML = `
            <div class="flex flex-col items-center justify-center gap-3 py-20 text-center">
                <span class="grid place-items-center w-14 h-14 rounded-2xl bg-primary/15 text-primary-soft"><i class="fa-solid fa-hourglass-half text-xl"></i></span>
                <h3 class="text-base font-bold text-foreground">Sem dados de ${activeTab} na base atual</h3>
                <p class="max-w-md text-xs text-muted-foreground">A base enviada ainda não traz registros para este indicador. Assim que os dados forem incluídos, a visão aparece aqui com os mesmos filtros e níveis de detalhe.</p>
            </div>`;
    }
}

function calcNpsFromRows(rows) {
    if (!rows || rows.length === 0) return null;
    const d = rows.reduce((a, b) => a + (b.d || 0), 0);
    const p = rows.reduce((a, b) => a + (b.p || 0), 0);
    const tot = rows.reduce((a, b) => a + (b.d || 0) + (b.n || 0) + (b.p || 0), 0);
    return tot > 0 ? Math.round(((p - d) / tot) * 100) : null;
}

function formatDeltaBadge(currentScore, prevScore) {
    if (prevScore === null || prevScore === undefined || currentScore === null) {
        return `<span class="text-muted-foreground font-semibold">Sem base</span>`;
    }
    const diff = currentScore - prevScore;
    if (diff > 0) {
        return `<span class="font-extrabold text-success">${prevScore} pts <span class="ml-1">(▲ +${diff})</span></span>`;
    }
    if (diff < 0) {
        return `<span class="font-extrabold text-red-400">${prevScore} pts <span class="ml-1">(▼ ${diff})</span></span>`;
    }
    return `<span class="font-extrabold text-muted-foreground">${prevScore} pts <span class="ml-1">(0)</span></span>`;
}

function renderWeeklyChart() {
    const canvas = document.getElementById('weeklyChartCanvas');
    if (!canvas) return;

    const isLight = document.documentElement.classList.contains('light');
    const tickColor = isLight ? '#64748b' : '#b9b3dc';
    const labelColor = isLight ? '#d9534f' : '#ffb3c4';

    const sourceData = filterList(npsData, null, true);
    const allUnfilteredMonthData = filterList(npsData, 'TODOS', true);

    const allDatesSorted = [...new Set(
        allUnfilteredMonthData.map(f => f.data).filter(d => d && d.trim() !== '')
    )].sort();

    const isDailyDrilldown = pinnedWeekForDailyView !== null && pinnedWeekForDailyView !== undefined;

    const headerTitleEl = canvas.closest('.p-2')?.querySelector('h4');
    const headerHintEl = canvas.closest('.p-2')?.querySelector('h4 + span');
    const chartHeaderRight = canvas.closest('.p-2')?.querySelector('.flex.items-center.justify-between');

    if (chartHeaderRight) {
        let btnVoltarSemanas = document.getElementById('btn-voltar-semanas-grafico');
        if (isDailyDrilldown) {
            if (!btnVoltarSemanas) {
                btnVoltarSemanas = document.createElement('button');
                btnVoltarSemanas.id = 'btn-voltar-semanas-grafico';
                btnVoltarSemanas.type = 'button';
                btnVoltarSemanas.onclick = voltarParaVisaoSemanas;
                btnVoltarSemanas.className = 'bg-primary/15 hover:bg-primary/25 text-primary text-[10px] px-2.5 py-1 rounded-lg font-extrabold transition-all flex items-center gap-1.5 border border-primary/30 cursor-pointer';
                chartHeaderRight.appendChild(btnVoltarSemanas);
            }
            btnVoltarSemanas.innerHTML = `<i class="fa-solid fa-arrow-left text-[9px]"></i> Voltar p/ Semanas (W${pinnedWeekForDailyView})`;
        } else if (btnVoltarSemanas) {
            btnVoltarSemanas.remove();
        }
    }

    if (isDailyDrilldown) {
        if (headerTitleEl) {
            headerTitleEl.innerText = `Evolução Diária · Semana W${pinnedWeekForDailyView} (NPS)`;
        }
        if (headerHintEl) {
            headerHintEl.innerText = `· Passe o mouse nos dias da W${pinnedWeekForDailyView} ou clique para travar o tooltip`;
        }

        const weekRows = sourceData.filter(f => String(f.semana) === String(pinnedWeekForDailyView));
        const weekDates = [...new Set(weekRows.map(f => f.data).filter(d => d && d.trim() !== ''))].sort();

        const formatDayLabel = (isoDate) => {
            const parts = isoDate.split('-');
            if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
            return isoDate;
        };

        const scores = weekDates.map(dt => {
            const val = calcNpsFromRows(weekRows.filter(f => f.data === dt));
            return val !== null ? val : 0;
        });

        const comparisonsByIdx = weekDates.map((dt, idx) => {
            const dayRows = weekRows.filter(f => f.data === dt);
            const currentScore = scores[idx];

            let prevDayScore = null;
            let prevDayLabel = 'Dia anterior';
            const globalIdx = allDatesSorted.indexOf(dt);
            if (globalIdx > 0) {
                const prevDt = allDatesSorted[globalIdx - 1];
                prevDayLabel = `Dia ant. (${formatDayLabel(prevDt)})`;
                prevDayScore = calcNpsFromRows(allUnfilteredMonthData.filter(f => f.data === prevDt));
            } else if (idx > 0) {
                const prevDt = weekDates[idx - 1];
                prevDayLabel = `Dia ant. (${formatDayLabel(prevDt)})`;
                prevDayScore = scores[idx - 1];
            }

            const prevWeekNum = Number(pinnedWeekForDailyView) - 1;
            const prevWeekRows = sourceData.filter(f => Number(f.semana) === prevWeekNum);
            const prevWeekScore = prevWeekRows.length > 0 ? calcNpsFromRows(prevWeekRows) : null;
            const prevWeekLabel = `Semana ant. (W${prevWeekNum})`;

            const monthCounts = {};
            dayRows.forEach(r => {
                if (r.mes) monthCounts[r.mes] = (monthCounts[r.mes] || 0) + 1;
            });
            const mainMonth = Object.keys(monthCounts).sort((a, b) => monthCounts[b] - monthCounts[a])[0];
            let prevMonthScore = null;
            let prevMonthLabel = 'Mês anterior';
            if (mainMonth) {
                const mIdx = ordemMesesOficial.indexOf(mainMonth.toUpperCase());
                if (mIdx > 0) {
                    const prevMonthName = ordemMesesOficial[mIdx - 1];
                    prevMonthLabel = `Mês ant. (${prevMonthName.slice(0, 3)})`;
                    prevMonthScore = calcNpsFromRows(
                        allUnfilteredMonthData.filter(f => (f.mes || '').toUpperCase() === prevMonthName)
                    );
                }
            }

            return {
                labelTitle: `Dia ${formatDayLabel(dt)} (W${pinnedWeekForDailyView})`,
                currentScore,
                prevDayLabel,
                prevDayScore,
                prevWeekLabel,
                prevWeekScore,
                prevMonthLabel,
                prevMonthScore
            };
        });

        const minVal = scores.length > 0 ? Math.min(...scores) : 0;
        const maxVal = scores.length > 0 ? Math.max(...scores) : 100;

        if (weeklyChartInstance) weeklyChartInstance.destroy();

        let lockedDayIdx = null;

        const updateDailyTooltip = (idx, isPinned) => {
            const tip = document.getElementById('weekly-chart-tooltip');
            if (!tip || idx === null || idx === undefined || !comparisonsByIdx[idx]) {
                if (tip) tip.classList.add('hidden');
                return;
            }
            const info = comparisonsByIdx[idx];
            const meta = weeklyChartInstance.getDatasetMeta(0);
            const pt = meta && meta.data ? meta.data[idx] : null;

            tip.innerHTML = `
                <div class="flex items-center justify-between pb-1.5 mb-2">
                    <span class="font-extrabold text-foreground">${info.labelTitle} · <span class="text-primary">${info.currentScore} pts</span></span>
                    ${isPinned
                        ? `<span class="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-black text-amber-400">TRAVADO</span>`
                        : `<span class="text-[9px] text-muted-foreground">Clique p/ travar</span>`
                    }
                </div>
                <div class="flex flex-col gap-1.5">
                    <div class="flex items-center justify-between gap-4">
                        <span class="text-muted-foreground">${info.prevDayLabel}:</span>
                        ${formatDeltaBadge(info.currentScore, info.prevDayScore)}
                    </div>
                    <div class="flex items-center justify-between gap-4">
                        <span class="text-muted-foreground">${info.prevWeekLabel}:</span>
                        ${formatDeltaBadge(info.currentScore, info.prevWeekScore)}
                    </div>
                    <div class="flex items-center justify-between gap-4">
                        <span class="text-muted-foreground">${info.prevMonthLabel}:</span>
                        ${formatDeltaBadge(info.currentScore, info.prevMonthScore)}
                    </div>
                </div>
            `;

            tip.classList.remove('hidden');
            if (pt) {
                const canvasWidth = canvas.clientWidth || 600;
                const tipWidth = 245;
                const leftPos = Math.min(Math.max(12, pt.x - tipWidth / 2), Math.max(12, canvasWidth - tipWidth - 12));
                const topPos = pt.y > 110 ? Math.max(8, pt.y - 122) : Math.min(95, pt.y + 14);
                tip.style.left = `${leftPos}px`;
                tip.style.top = `${topPos}px`;
            }
        };

        const ctx = canvas.getContext('2d');
        const chartHeight = canvas.parentElement?.clientHeight || 260;

        const areaGradient = ctx.createLinearGradient(0, 10, 0, chartHeight - 10);
        areaGradient.addColorStop(0, isLight ? 'rgba(235, 106, 86, 0.38)' : 'rgba(255, 107, 129, 0.46)');
        areaGradient.addColorStop(0.55, isLight ? 'rgba(235, 106, 86, 0.14)' : 'rgba(255, 107, 129, 0.16)');
        areaGradient.addColorStop(1, 'rgba(255, 107, 129, 0.0)');

        const lineStrokeColor = isLight ? '#eb6a56' : '#ff7b8e';

        weeklyChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: weekDates.map(formatDayLabel),
                datasets: [{
                    label: `Evolução Diária W${pinnedWeekForDailyView}`,
                    data: scores,
                    borderColor: lineStrokeColor,
                    borderWidth: 2,
                    backgroundColor: areaGradient,
                    fill: 'start',
                    tension: 0.42,
                    cubicInterpolationMode: 'monotone',
                    pointBackgroundColor: lineStrokeColor,
                    pointBorderColor: isLight ? '#ffffff' : '#1b163a',
                    pointBorderWidth: 1.5,
                    pointRadius: 4,
                    pointHoverRadius: 6.5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                layout: { padding: { top: 26, bottom: 4, left: 6, right: 12 } },
                onClick: (_event, elements) => {
                    if (elements.length > 0) {
                        const idx = elements[0].index;
                        if (lockedDayIdx === idx) {
                            lockedDayIdx = null;
                            const tip = document.getElementById('weekly-chart-tooltip');
                            if (tip) tip.classList.add('hidden');
                        } else {
                            lockedDayIdx = idx;
                            updateDailyTooltip(idx, true);
                        }
                    }
                },
                onHover: (event, chartElements) => {
                    event.native.target.style.cursor = chartElements[0] ? 'pointer' : 'default';
                    if (lockedDayIdx !== null) return;
                    if (chartElements.length > 0) {
                        updateDailyTooltip(chartElements[0].index, false);
                    } else {
                        const tip = document.getElementById('weekly-chart-tooltip');
                        if (tip) tip.classList.add('hidden');
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: false },
                    datalabels: {
                        display: true,
                        color: labelColor,
                        align: 'top',
                        offset: 5,
                        font: { weight: '700', size: 10 },
                        formatter: (val) => `${val}`
                    }
                },
                scales: {
                    x: {
                        border: { display: false },
                        ticks: { color: tickColor, font: { size: 10 }, padding: 6 },
                        grid: { display: false }
                    },
                    y: {
                        border: { display: false },
                        suggestedMin: minVal - 3,
                        suggestedMax: maxVal + 5,
                        ticks: { color: tickColor, font: { size: 10 }, padding: 8 },
                        grid: { display: false }
                    }
                }
            }
        });

        if (weekDates.length > 0) {
            setTimeout(() => updateDailyTooltip(0, false), 20);
        }
        return;
    }

    if (headerTitleEl) {
        headerTitleEl.innerText = `Evolução por Semana do Ano (NPS)`;
    }
    if (headerHintEl) {
        headerHintEl.innerText = `· Passe o mouse para comparar ou clique no tooltip para travar nos dias da semana`;
    }

    const semanas = [...new Set(sourceData.map(f => f.semana))].sort((a, b) => a - b);

    const scores = semanas.map(sem => {
        const semData = sourceData.filter(f => f.semana === sem);
        const val = calcNpsFromRows(semData);
        return val !== null ? val : 0;
    });

    const comparisonsByIdx = semanas.map((sem, idx) => {
        const semData = sourceData.filter(f => f.semana === sem);
        const currentScore = scores[idx];

        const semDates = [...new Set(semData.map(f => f.data).filter(d => d && d.trim() !== ''))].sort();
        let dayScore = null;
        let prevDayScore = null;
        let prevDayLabel = 'Dia anterior';
        if (semDates.length > 0) {
            const lastDay = semDates[semDates.length - 1];
            dayScore = calcNpsFromRows(semData.filter(f => f.data === lastDay));
            const globalDayIdx = allDatesSorted.indexOf(lastDay);
            if (globalDayIdx > 0) {
                const prevDate = allDatesSorted[globalDayIdx - 1];
                prevDayLabel = `Dia ant. (${prevDate.slice(8, 10)}/${prevDate.slice(5, 7)})`;
                prevDayScore = calcNpsFromRows(allUnfilteredMonthData.filter(f => f.data === prevDate));
            }
        }

        const prevWeekScore = idx > 0 ? scores[idx - 1] : null;
        const prevWeekLabel = idx > 0 ? `Semana ant. (W${semanas[idx - 1]})` : 'Semana anterior';

        const monthCounts = {};
        semData.forEach(r => {
            if (r.mes) monthCounts[r.mes] = (monthCounts[r.mes] || 0) + 1;
        });
        const mainMonth = Object.keys(monthCounts).sort((a, b) => monthCounts[b] - monthCounts[a])[0];
        let prevMonthScore = null;
        let prevMonthLabel = 'Mês anterior';
        if (mainMonth) {
            const mIdx = ordemMesesOficial.indexOf(mainMonth.toUpperCase());
            if (mIdx > 0) {
                const prevMonthName = ordemMesesOficial[mIdx - 1];
                prevMonthLabel = `Mês ant. (${prevMonthName.slice(0, 3)})`;
                prevMonthScore = calcNpsFromRows(
                    allUnfilteredMonthData.filter(f => (f.mes || '').toUpperCase() === prevMonthName)
                );
            }
        }

        return {
            week: sem,
            currentScore,
            dayScore,
            prevDayLabel,
            prevDayScore,
            prevWeekLabel,
            prevWeekScore,
            prevMonthLabel,
            prevMonthScore
        };
    });

    const minVal = scores.length > 0 ? Math.min(...scores) : 0;
    const maxVal = scores.length > 0 ? Math.max(...scores) : 100;

    if (weeklyChartInstance) weeklyChartInstance.destroy();

    const updateCustomTooltip = (idx, isPinned) => {
        const tip = document.getElementById('weekly-chart-tooltip');
        if (!tip || idx === null || idx === undefined || !comparisonsByIdx[idx]) {
            if (tip) tip.classList.add('hidden');
            return;
        }
        const info = comparisonsByIdx[idx];
        const meta = weeklyChartInstance.getDatasetMeta(0);
        const pt = meta && meta.data ? meta.data[idx] : null;

        tip.innerHTML = `
            <div class="flex items-center justify-between pb-1.5 mb-2">
                <span class="font-extrabold text-foreground">Semana W${info.week} · <span class="text-primary">${info.currentScore} pts</span></span>
                <button
                    type="button"
                    data-lock-week="${info.week}"
                    class="pointer-events-auto cursor-pointer rounded px-1.5 py-0.5 text-[9px] font-black transition-colors ${isPinned
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-primary/15 text-primary hover:bg-primary/25'}"
                >
                    ${isPinned ? 'TRAVADO (DIAS)' : 'Clique p/ travar'}
                </button>
            </div>
            <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between gap-4">
                    <span class="text-muted-foreground">${info.prevDayLabel}:</span>
                    ${formatDeltaBadge(info.dayScore !== null ? info.dayScore : info.currentScore, info.prevDayScore)}
                </div>
                <div class="flex items-center justify-between gap-4">
                    <span class="text-muted-foreground">${info.prevWeekLabel}:</span>
                    ${formatDeltaBadge(info.currentScore, info.prevWeekScore)}
                </div>
                <div class="flex items-center justify-between gap-4">
                    <span class="text-muted-foreground">${info.prevMonthLabel}:</span>
                    ${formatDeltaBadge(info.currentScore, info.prevMonthScore)}
                </div>
            </div>
        `;

        const lockBtn = tip.querySelector('[data-lock-week]');
        if (lockBtn) {
            lockBtn.onclick = (ev) => {
                ev.stopPropagation();
                const wk = lockBtn.getAttribute('data-lock-week');
                pinnedWeekForDailyView = wk;
                lockedChartWeek = String(wk);
                renderWeeklyChart();
            };
        }

        tip.classList.remove('hidden');
        if (pt) {
            const canvasWidth = canvas.clientWidth || 600;
            const tipWidth = 245;
            const leftPos = Math.min(Math.max(12, pt.x - tipWidth / 2), Math.max(12, canvasWidth - tipWidth - 12));
            const topPos = pt.y > 110 ? Math.max(8, pt.y - 122) : Math.min(95, pt.y + 14);
            tip.style.left = `${leftPos}px`;
            tip.style.top = `${topPos}px`;
        }
    };

    const ctx = canvas.getContext('2d');
    const chartHeight = canvas.parentElement?.clientHeight || 260;

    const areaGradient = ctx.createLinearGradient(0, 10, 0, chartHeight - 10);
    areaGradient.addColorStop(0, isLight ? 'rgba(235, 106, 86, 0.38)' : 'rgba(255, 107, 129, 0.46)');
    areaGradient.addColorStop(0.55, isLight ? 'rgba(235, 106, 86, 0.14)' : 'rgba(255, 107, 129, 0.16)');
    areaGradient.addColorStop(1, 'rgba(255, 107, 129, 0.0)');

    const lineStrokeColor = isLight ? '#eb6a56' : '#ff7b8e';

    weeklyChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: semanas.map(s => `W${s}`),
            datasets: [{
                label: 'Evolução NPS',
                data: scores,
                borderColor: lineStrokeColor,
                borderWidth: 2,
                backgroundColor: areaGradient,
                fill: 'start',
                tension: 0.46,
                cubicInterpolationMode: 'monotone',
                pointBackgroundColor: semanas.map(s => selectedSemanas.includes(String(s)) ? '#f59e0b' : lineStrokeColor),
                pointBorderColor: isLight ? '#ffffff' : '#1b163a',
                pointBorderWidth: 1.5,
                pointRadius: semanas.map(s => selectedSemanas.includes(String(s)) ? 6 : 3.5),
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: { padding: { top: 26, bottom: 4, left: 6, right: 12 } },
            onClick: (_event, elements) => {
                if (elements.length > 0) {
                    const idx = elements[0].index;
                    const weekLabel = weeklyChartInstance.data.labels[idx];
                    const weekNum = weekLabel.replace('W', '');
                    pinnedWeekForDailyView = weekNum;
                    lockedChartWeek = String(weekNum);
                    renderWeeklyChart();
                }
            },
            onHover: (event, chartElements) => {
                event.native.target.style.cursor = chartElements[0] ? 'pointer' : 'default';
                if (lockedChartWeek !== null) return;
                if (chartElements.length > 0) {
                    updateCustomTooltip(chartElements[0].index, false);
                } else {
                    const tip = document.getElementById('weekly-chart-tooltip');
                    if (tip) tip.classList.add('hidden');
                }
            },
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false },
                datalabels: {
                    display: true,
                    color: labelColor,
                    align: 'top',
                    offset: 5,
                    font: { weight: '700', size: 10 },
                    formatter: (val) => `${val}`
                }
            },
            scales: {
                x: {
                    border: { display: false },
                    ticks: { color: tickColor, font: { size: 10 }, padding: 6 },
                    grid: { display: false }
                },
                y: {
                    border: { display: false },
                    suggestedMin: minVal - 3,
                    suggestedMax: maxVal + 5,
                    ticks: { color: tickColor, font: { size: 10 }, padding: 8 },
                    grid: { display: false }
                }
            }
        }
    });

    if (lockedChartWeek !== null) {
        const lockedIdx = semanas.findIndex(s => String(s) === String(lockedChartWeek));
        if (lockedIdx > -1) {
            setTimeout(() => updateCustomTooltip(lockedIdx, true), 20);
        } else {
            lockedChartWeek = null;
        }
    }
}

function getInteractiveTableHTMLForMonth(monthVal) {
    let dataScope = filterList(activeTab === 'NPS' ? npsData : quartisData, monthVal);

    if (selectedSup) {
        dataScope = dataScope.filter(f => f.supervisor === selectedSup);
    } else if (selectedAgentBp) {
        dataScope = dataScope.filter(f => f.bp_agente === selectedAgentBp);
    }

    const groupKey = getComparisonGroupKey();
    const labelColHeader = groupKey === 'agente' ? 'Agente' : 'SAG';

    const groups = [...new Set(dataScope.map(f => f[groupKey]))].filter(x => x && x !== 'N/A').sort();
    let htmlRows = "";

    groups.forEach(grp => {
        const grpData = dataScope.filter(f => f[groupKey] === grp);
        if (activeTab === 'NPS') {
            const d = grpData.reduce((a, b) => a + b.d, 0), n = grpData.reduce((a, b) => a + b.n, 0), p = grpData.reduce((a, b) => a + b.p, 0), tot = d + n + p;
            const score = tot > 0 ? Math.round(((p - d) / tot) * 100) : 0;
            htmlRows += `
                <tr class="bg-card hover:bg-secondary transition-colors">
                    <td class="p-2 font-bold text-white max-w-[150px] truncate" title="${grp}">${grp}</td>
                    <td class="p-2 text-center text-red-400 font-medium">${d.toLocaleString('pt-BR')}</td>
                    <td class="p-2 text-center text-yellow-400 font-medium">${n.toLocaleString('pt-BR')}</td>
                    <td class="p-2 text-center text-green-400 font-medium">${p.toLocaleString('pt-BR')}</td>
                    <td class="p-2 text-center text-gray-300 font-bold">${tot.toLocaleString('pt-BR')}</td>
                    <td class="p-2 text-center">${getNpsBadgeHTML(score)}</td>
                </tr>
            `;
        } else {
            const metricKey = activeTab === 'Corte' ? 'corte' : (activeTab === 'Rechamada' ? 'rechamada' : 'transf');
            const qtd = grpData.reduce((a, b) => a + b[metricKey + '_qtd'], 0), tot = grpData.reduce((a, b) => a + b.total_chamadas, 0);
            const pct = tot > 0 ? ((qtd / tot) * 100).toFixed(2) : "0.00";
            htmlRows += `
                <tr class="bg-card hover:bg-secondary transition-colors">
                    <td class="p-2 font-bold text-white max-w-[150px] truncate" title="${grp}">${grp}</td>
                    <td class="p-2 text-center text-red-400 font-medium">${qtd.toLocaleString('pt-BR')}</td>
                    <td class="p-2 text-center text-gray-300 font-bold">${tot.toLocaleString('pt-BR')}</td>
                    <td class="p-2 text-center font-bold text-highlight">${pct}%</td>
                </tr>
            `;
        }
    });

    return `
        <table class="w-full text-left text-xs whitespace-nowrap min-w-full">
            <thead class="bg-card text-gray-400 uppercase text-[10px]">
                <tr>
                    <th class="p-2">${labelColHeader}</th>
                    ${activeTab === 'NPS' ? '<th class="p-2 text-center">D</th><th class="p-2 text-center">N</th><th class="p-2 text-center">P</th><th class="p-2 text-center">Total</th><th class="p-2 text-center">NPS</th>' : '<th class="p-2 text-center">Ocorr.</th><th class="p-2 text-center">Total</th><th class="p-2 text-center">%</th>'}
                </tr>
            </thead>
            <tbody class="divide-y divide-border/30">${htmlRows || '<tr><td colspan="6" class="p-4 text-center text-gray-500">Nenhum dado.</td></tr>'}</tbody>
        </table>
    `;
}

// ---- Enhancements (export menu, extra cards, sortable tables, contextual insights) ----
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const npsScore = rows => { const d = rows.reduce((a, x) => a + (+x.d || 0), 0), p = rows.reduce((a, x) => a + (+x.p || 0), 0), t = rows.reduce((a, x) => a + (+x.d || 0) + (+x.n || 0) + (+x.p || 0), 0); return t ? ((p - d) / t * 100) : null };
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
    function currentNps() { try { return filterList(npsData).filter(x => x.sag && x.sag !== 'N/A') } catch (e) { return npsData || [] } }
    function currentFcr() { try { return filterList(fcrData) } catch (e) { return fcrData || [] } }
    function selected(key, val) { const a = selectedFilters[key] || (selectedFilters[key] = []); const i = a.indexOf(val); if (i >= 0) a.splice(i, 1); else a.push(val); if (key === 'sag') { selectedFilters.supervisor = []; selectedFilters.agente_filtro = [] } if (key === 'supervisor') selectedFilters.agente_filtro = []; renderFilterDropdowns(); renderTable() }
    window.__enhancedToggle = selected;
    function addExport() {
        const header = document.getElementById('top-header-actions') || document.querySelector('main header .flex.flex-wrap.items-center.gap-3');
        if (!header || $('enhanced-export-button')) return;
        const wrap = document.createElement('div'); wrap.className = 'relative';
        wrap.innerHTML = `<button id="enhanced-export-button" class="enhanced-btn" type="button">↓ Exportar dados ▾</button><div id="enhanced-export-menu" class="hidden"><button onclick="window.__enhancedExport('view')">Exportar tabela/visão atual (CSV)</button><button onclick="window.__enhancedExport('view-xlsx')">Exportar tabela/visão atual (Excel)</button><button onclick="window.__enhancedExport('base')">Extração da base consolidada (CSV)</button><button onclick="window.__enhancedExport('base-xlsx')">Base consolidada (Excel)</button><button onclick="window.__enhancedExport('pdf')">Gerar relatório executivo (PDF)</button></div>`;
        header.prepend(wrap);
        $('enhanced-export-button').addEventListener('click', e => { e.stopPropagation(); $('enhanced-export-menu').classList.toggle('hidden') });
        document.addEventListener('click', () => $('enhanced-export-menu')?.classList.add('hidden'));
    }
    function notify(level, message) {
        try {
            window.dispatchEvent(new CustomEvent('painel:notify', { detail: { level, message } }));
        } catch (e) {
            console.warn(message);
        }
    }
    function xlsxDownload(rows, name) { if (!rows.length) { notify('warning', 'Não há registros para exportar com os filtros atuais.'); return } if (!window.XLSX) { csvDownload(rows, name); return } const ws = XLSX.utils.json_to_sheet(rows); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Dados'); XLSX.writeFile(wb, name + '.xlsx') }
    function csvDownload(rows, name) {
        if (!rows.length) { notify('warning', 'Não há registros para exportar com os filtros atuais.'); return }
        const cols = [...new Set(rows.flatMap(x => Object.keys(x)))];
        const csv = '\ufeff' + [cols.join(';'), ...rows.map(r => cols.map(c => { let v = r[c] ?? ''; return '"' + String(v).replace(/"/g, '""') + '"' }).join(';'))].join('\r\n');
        const a = document.createElement('a'), u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); a.href = u; a.download = name + '.csv'; a.click(); URL.revokeObjectURL(u);
    }
    window.__enhancedExport = function (kind) {
        const n = currentNps(), f = currentFcr();
        if (kind === 'pdf') { window.print(); return }
        if (kind === 'base' || kind === 'base-xlsx') { const rows = [...n.map(x => ({ ...x, base_origem: 'NPS' })), ...f.map(x => ({ ...x, base_origem: 'FCR' }))]; if (kind === 'base-xlsx') xlsxDownload(rows, 'base_consolidada_filtrada'); else csvDownload(rows, 'base_consolidada_filtrada'); return }
        const table = $('main-content-area')?.querySelector('table');
        if (!table) { if (kind === 'view-xlsx') xlsxDownload(n, 'visao_atual_nps'); else csvDownload(n, 'visao_atual_nps'); return }
        const rows = [...table.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('th,td')].map(td => td.innerText.trim()));
        if (kind === 'view-xlsx') { xlsxDownload(rows.map((r, i) => Object.fromEntries(r.map((v, j) => ['Coluna ' + (j + 1), v]))), 'tabela_atual_filtrada'); return }
        const csv = '\ufeff' + rows.map(r => r.map(v => '"' + v.replace(/"/g, '""') + '"').join(';')).join('\r\n');
        const a = document.createElement('a'), u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); a.href = u; a.download = 'tabela_atual_filtrada.csv'; a.click(); URL.revokeObjectURL(u);
    };
    function addAnalysisCards() {
        const main = $('main-content-area'); if (!main || $('enhanced-cross-cards')) return;
        const box = document.createElement('section'); box.id = 'enhanced-cross-cards'; box.className = 'grid grid-cols-1 xl:grid-cols-2 gap-4';
        box.innerHTML = `<div class="enhanced-card"><h3>NPS por Safra de contratação</h3><div id="enhanced-safra-table"></div></div><div class="enhanced-card"><h3>NPS por Turno</h3><div id="enhanced-turno-table"></div></div>`;
        main.appendChild(box); renderCrossCards();
    }
    function renderCrossCards() {
        const host = $('enhanced-safra-table'); if (!host) return;
        const rows = currentNps(), map = {};
        rows.forEach(x => { const k = x.safra || 'Não informado'; (map[k] ??= []).push(x) });
        const arr = Object.entries(map).map(([name, list]) => ({ name, total: list.reduce((a, x) => a + (+x.d || 0) + (+x.n || 0) + (+x.p || 0), 0), score: npsScore(list) })).sort((a, b) => (b.score ?? -999) - (a.score ?? -999));
        host.innerHTML = arr.length ? `<table class="enhanced-table"><thead><tr><th>Safra</th><th>Volume</th><th>NPS</th></tr></thead><tbody>${arr.map(x => `<tr><td>${esc(x.name)}</td><td>${x.total.toLocaleString('pt-BR')}</td><td>${x.score === null ? '—' : x.score.toFixed(1) + ' pts'}</td></tr>`).join('')}</tbody></table>` : '<span class="enhanced-muted">Sem dados no recorte atual.</span>';
        const shiftHost = $('enhanced-turno-table');
        if (shiftHost) { const byShift = {}; rows.forEach(x => { const k = x.turno || 'Não informado'; (byShift[k] ??= []).push(x) }); const shifts = Object.entries(byShift).map(([name, list]) => ({ name, total: list.reduce((a, x) => a + (+x.d || 0) + (+x.n || 0) + (+x.p || 0), 0), score: npsScore(list) })).sort((a, b) => (b.score ?? -999) - (a.score ?? -999)); shiftHost.innerHTML = shifts.length ? `<table class="enhanced-table"><thead><tr><th>Turno</th><th>Volume</th><th>NPS</th></tr></thead><tbody>${shifts.map(x => `<tr><td>${esc(x.name)}</td><td>${x.total.toLocaleString('pt-BR')}</td><td>${x.score === null ? '—' : x.score.toFixed(1) + ' pts'}</td></tr>`).join('')}</tbody></table>` : '<span class="enhanced-muted">Sem dados no recorte atual.</span>' }
    }
    function addAgentQuartile() {
        const main = $('main-content-area'); if (!main || $('enhanced-quartile-panel')) return;
        const panel = document.createElement('section'); panel.id = 'enhanced-quartile-panel'; panel.className = 'enhanced-card';
        panel.innerHTML = `<div class="flex flex-wrap items-center justify-between gap-2"><h3>Comparativo do agente com seu quartil NPS</h3><span class="enhanced-muted">Quartil calculado na base de quartis por mês/SAG</span></div><div id="enhanced-quartile-content" class="enhanced-muted">Selecione um agente para visualizar o comparativo.</div>`;
        main.appendChild(panel); renderAgentQuartile();
    }
    let chosenQuartile = 'AUTO';
    function renderAgentQuartile() {
        const host = $('enhanced-quartile-content'); if (!host) return;
        if (!selectedAgentBp) { host.textContent = 'Selecione um agente para visualizar o comparativo.'; return }
        const subset = (quartisData || []).filter(x => String(x.bp_agente) === String(selectedAgentBp));
        const m = selectedFilters.mes?.[0] || subset[0]?.mes;
        const row = subset.find(x => x.mes === m) || subset[0]; if (!row) { host.textContent = 'Não há classificação de quartil para este agente no recorte.'; return }
        const q = chosenQuartile === 'AUTO' ? (row.q_nps_m || 'Q4') : chosenQuartile, sag = row.sag;
        const peer = (quartisData || []).filter(x => x.mes === row.mes && x.sag === sag && x.q_nps_m === q);
        const peerBps = new Set(peer.map(x => String(x.bp_agente)));
        const calcForBp = bp => { const r = npsData.filter(x => x.mes === row.mes && String(x.bp_agente) === String(bp)); return npsScore(r) };
        const peerScores = [...peerBps].map(calcForBp).filter(Number.isFinite);
        const agentNps = calcForBp(selectedAgentBp);
        host.innerHTML = `<div class="enhanced-toolbar">${['AUTO', 'Q1', 'Q2', 'Q3', 'Q4'].map(v => `<button class="enhanced-chip ${(chosenQuartile === v) ? 'active' : ''}" onclick="window.__setQuartile('${v}')">${v === 'AUTO' ? 'Quartil do agente' : v}</button>`).join('')}<span class="enhanced-chip">${peerBps.size} agentes no quartil</span><span class="enhanced-chip">Mês: ${esc(row.mes)}</span></div><p class="enhanced-muted" style="margin-top:8px">Agente BP ${esc(selectedAgentBp)} · NPS do agente: ${agentNps === null ? 'não disponível' : agentNps.toFixed(1) + ' pts'} · Média NPS do quartil: ${peerScores.length ? avg(peerScores).toFixed(1) + ' pts' : 'não disponível'}</p>`;
    }
    window.__setQuartile = q => { chosenQuartile = q; renderAgentQuartile() };

    function addSortToEveryTable() {
        document.querySelectorAll('#main-content-area table').forEach(t => {
            t.querySelectorAll('thead th').forEach((th, i) => {
                if (th.dataset.enhSort) return; th.dataset.enhSort = '1'; th.style.cursor = 'pointer'; th.title = 'Clique para ordenar';
                th.addEventListener('click', () => {
                    const body = t.tBodies[0]; if (!body) return; const asc = th.dataset.sortDir !== 'asc'; th.dataset.sortDir = asc ? 'asc' : 'desc';
                    [...body.rows].sort((a, b) => { const x = a.cells[i]?.innerText.trim() || '', y = b.cells[i]?.innerText.trim() || '', nx = parseFloat(x.replace(/[^\d,-]/g, '').replace(',', '.')), ny = parseFloat(y.replace(/[^\d,-]/g, '').replace(',', '.')); const c = Number.isFinite(nx) && Number.isFinite(ny) ? nx - ny : x.localeCompare(y, 'pt-BR'); return asc ? c : -c }).forEach(r => body.appendChild(r));
                    th.innerText = th.innerText.replace(/[↑↓↕]\s*$/, '') + (asc ? ' ↑' : ' ↓');
                });
            });
        });
    }
    function addSAGFocus() {
        const root = $('main-content-area'); if (!root || root.dataset.focusBound) return; root.dataset.focusBound = '1';
        root.addEventListener('click', e => {
            if (currentView !== 'SAG') return;
            const tr = e.target.closest('tbody tr'); if (!tr) return;
            const name = tr.cells?.[0]?.innerText?.trim(); if (!name || /total|nenhum/i.test(name)) return;
            const match = (npsData || []).some(x => x.sag === name); if (!match) return;
            selectedFilters.sag = [name]; selectedFilters.supervisor = []; selectedFilters.agente_filtro = [];
            renderFilterDropdowns(); renderTable();
        });
    }
    function enhanceDateLogic() {
        ['date-start', 'date-end'].forEach(id => { const el = $(id); if (!el || el.dataset.enhancedDate) return; el.dataset.enhancedDate = '1'; el.addEventListener('change', () => { if (el.value) { selectedFilters.mes = []; const m = $('select-mes'); if (m) m.value = ''; if (typeof renderFilterDropdowns === 'function') renderFilterDropdowns(); renderTable(); } }) });
    }
    function renderContextInsights() {
        const host = $('insights-content-wrapper'); if (!host || !isInsightsOpen) return;
        const n = currentNps(), f = currentFcr(); let title = 'Visão geral da operação', body = '';
        if (selectedAgentBp) { title = 'Agente / BP ' + selectedAgentBp; const mine = n.filter(x => String(x.bp_agente) === String(selectedAgentBp)); const team = n.filter(x => x.supervisor === selectedSup || (selectedSup == null && x.sag === (targetSag || selectedFilters.sag[0]))); body = `NPS do agente no recorte: <b>${npsScore(mine) === null ? 'sem dados' : npsScore(mine).toFixed(1) + ' pts'}</b>. Referência do grupo selecionado: <b>${npsScore(team) === null ? 'sem dados' : npsScore(team).toFixed(1) + ' pts'}</b>.` }
        else if (selectedSup) { title = 'Supervisor ' + selectedSup; const mine = n.filter(x => x.supervisor === selectedSup); const fc = f.filter(x => x.supervisor === selectedSup); const sim = fc.reduce((a, x) => a + (+x.sim || 0), 0), tot = fc.reduce((a, x) => a + (+x.sim || 0) + (+x.nao || 0), 0); body = `NPS da equipe: <b>${npsScore(mine) === null ? 'sem dados' : npsScore(mine).toFixed(1) + ' pts'}</b>. FCR da equipe: <b>${tot ? (sim / tot * 100).toFixed(1) + '%' : 'sem dados'}</b>, em ${tot.toLocaleString('pt-BR')} contatos classificados.` }
        else if (selectedFilters.sag.length || (targetSag && targetSag !== 'TODAS')) { const sag = selectedFilters.sag[0] || targetSag; title = 'SAG ' + sag; const mine = n.filter(x => x.sag === sag), fc = f.filter(x => x.sag === sag); const motifs = {}; mine.filter(x => (+x.d || 0) > 0).forEach(x => motifs[x.motivo || 'Não informado'] = (motifs[x.motivo || 'Não informado'] || 0) + (+x.d || 0)); const top = Object.entries(motifs).sort((a, b) => b[1] - a[1])[0]; const sim = fc.reduce((a, x) => a + (+x.sim || 0), 0), tot = fc.reduce((a, x) => a + (+x.sim || 0) + (+x.nao || 0), 0); body = `NPS da SAG: <b>${npsScore(mine) === null ? 'sem dados' : npsScore(mine).toFixed(1) + ' pts'}</b>. Principal motivo associado a detratores: <b>${top ? esc(top[0]) + ' (' + top[1] + ')' : 'sem motivo identificado'}</b>. FCR: <b>${tot ? (sim / tot * 100).toFixed(1) + '%' : 'sem dados'}</b>.` }
        else { const by = {}; n.forEach(x => (by[x.sag] ??= []).push(x)); const ranked = Object.entries(by).map(([s, r]) => ({ s, score: npsScore(r) })).filter(x => x.score !== null).sort((a, b) => a.score - b.score); body = `NPS geral no recorte: <b>${npsScore(n) === null ? 'sem dados' : npsScore(n).toFixed(1) + ' pts'}</b>. SAG com menor NPS: <b>${ranked[0]?.s || 'sem dados'}</b>; maior NPS: <b>${ranked.at(-1)?.s || 'sem dados'}</b>. Total de ${n.length.toLocaleString('pt-BR')} registros agregados na visão atual.` }
        const card = document.createElement('div'); card.id = 'enhanced-context-insight'; card.className = 'col-span-full enhanced-card'; card.innerHTML = `<h3>Insight contextual · ${esc(title)}</h3><div class="enhanced-muted">${body}</div>`; const old = $('enhanced-context-insight'); if (old) old.remove(); host.appendChild(card);
    }
    function rerenderExtras() {
        renderCrossCards(); renderAgentQuartile(); addSortToEveryTable(); addSAGFocus(); renderContextInsights();
    }
    function init() {
        addExport(); addAnalysisCards(); addAgentQuartile(); enhanceDateLogic();
        const oldToggle = window.toggleInsightsAccordion; if (oldToggle && !oldToggle.__enhancedWrapped) { window.toggleInsightsAccordion = function () { const r = oldToggle.apply(this, arguments); setTimeout(renderContextInsights, 0); return r }; window.toggleInsightsAccordion.__enhancedWrapped = true }
        const oldRender = window.renderTable;
        if (oldRender && !oldRender.__enhancedWrapped) { window.renderTable = function () { const r = oldRender.apply(this, arguments); setTimeout(rerenderExtras, 0); return r }; window.renderTable.__enhancedWrapped = true }
        setTimeout(() => { rerenderExtras(); }, 800);
    }
    window.__enhancedInit = init;
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

// init() is called by PainelDashboard.tsx once the page markup is mounted.