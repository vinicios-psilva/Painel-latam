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
        let periodKeyMode = 'm';
        let isInsightsOpen = false;
        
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
                        <span>${labelName}</span>${icon}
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
                } else {
                    valA = Number(valA) || 0;
                    valB = Number(valB) || 0;
                    return sortDir === 'asc' ? valA - valB : valB - valA;
                }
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
                if(icon) icon.style.transform = 'rotate(180deg)';
            } else {
                container.classList.remove('max-h-[3500px]', 'opacity-100', 'mb-6');
                container.classList.add('max-h-0', 'opacity-0');
                if(icon) icon.style.transform = 'rotate(0deg)';
            }
        }

        function generateAndRenderInsights() {
            const wrapper = document.getElementById('insights-content-wrapper');
            if(!wrapper) return;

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

                const sagMap = {};
                const canalMap = {};
                const modelMap = {};
                const supMap = {};
                const motMap = {};
                const weekMap = {};

                sourceData.forEach(item => {
                    if(!sagMap[item.sag]) sagMap[item.sag] = { d: 0, n: 0, p: 0, tot: 0 };
                    sagMap[item.sag].d += item.d; sagMap[item.sag].n += item.n; sagMap[item.sag].p += item.p; sagMap[item.sag].tot += (item.d + item.n + item.p);

                    if(!canalMap[item.canal]) canalMap[item.canal] = { d: 0, n: 0, p: 0, tot: 0 };
                    canalMap[item.canal].d += item.d; canalMap[item.canal].n += item.n; canalMap[item.canal].p += item.p; canalMap[item.canal].tot += (item.d + item.n + item.p);

                    if(!modelMap[item.modelo]) modelMap[item.modelo] = { d: 0, n: 0, p: 0, tot: 0 };
                    modelMap[item.modelo].d += item.d; modelMap[item.modelo].n += item.n; modelMap[item.modelo].p += item.p; modelMap[item.modelo].tot += (item.d + item.n + item.p);

                    if(!supMap[item.supervisor]) supMap[item.supervisor] = { d: 0, n: 0, p: 0, tot: 0 };
                    supMap[item.supervisor].d += item.d; supMap[item.supervisor].tot += (item.d + item.n + item.p);

                    if (item.motivo && item.motivo !== 'N/A') {
                        if(!motMap[item.motivo]) motMap[item.motivo] = { d: 0, p: 0, tot: 0 };
                        motMap[item.motivo].d += item.d; motMap[item.motivo].p += item.p; motMap[item.motivo].tot += (item.d + item.n + item.p);
                    }

                    if(!weekMap[item.semana]) weekMap[item.semana] = { d: 0, p: 0, tot: 0 };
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
                    if(tot > 0) {
                        const sc = Math.round(((weekMap[w].p - weekMap[w].d)/tot)*100);
                        if(sc < worstWeekScore) { worstWeekScore = sc; worstWeek = `W${w}`; }
                    }
                });

                let topSupOfensor = 'N/A', topSupDetrPct = 0;
                Object.keys(supMap).forEach(sp => {
                    if(totalFilteredD > 0) {
                        const pct = (supMap[sp].d / totalFilteredD) * 100;
                        if(pct > topSupDetrPct) { topSupDetrPct = pct; topSupOfensor = sp; }
                    }
                });

                let worstCanal = 'N/A', maxCanalDetrPct = 0;
                Object.keys(canalMap).forEach(c => {
                    if(totalFilteredD > 0) {
                        const pct = (canalMap[c].d / totalFilteredD) * 100;
                        if(pct > maxCanalDetrPct) { maxCanalDetrPct = pct; worstCanal = c; }
                    }
                });

                let bestModel = 'N/A', bestModelScore = -999;
                Object.keys(modelMap).forEach(m => {
                    const tot = modelMap[m].tot;
                    if(tot > 0) {
                        const sc = Math.round(((modelMap[m].p - modelMap[m].d)/tot)*100);
                        if(sc > bestModelScore) { bestModelScore = sc; bestModel = m; }
                    }
                });

                const alavancagemBase = totalFilteredTot > 0 ? (totalFilteredP / totalFilteredTot * 100).toFixed(1) : 0;

                let topMotivoD = 'N/A', topMotivoDPct = 0;
                let topMotivoP = 'N/A', topMotivoPPct = 0;
                Object.keys(motMap).forEach(m => {
                    if(totalFilteredD > 0) {
                        const pctD = (motMap[m].d / totalFilteredD) * 100;
                        if(pctD > topMotivoDPct) { topMotivoDPct = pctD; topMotivoD = m; }
                    }
                    if(totalFilteredP > 0) {
                        const pctP = (motMap[m].p / totalFilteredP) * 100;
                        if(pctP > topMotivoPPct) { topMotivoPPct = pctP; topMotivoP = m; }
                    }
                });

                const totalAgentesUnicos = [...new Set(sourceData.map(x => x.agente))].length;
                const totalSemanasAnalisadas = Object.keys(weekMap).length;

                htmlInsights = `
                    <div class="bg-background p-4 rounded-xl border border-border flex flex-col gap-2 shadow">
                        <div class="font-bold text-primary flex items-center gap-2 border-b border-border pb-2">
                            <i class="fa-solid fa-chart-pie"></i> 1. Volumetria & Concentração por SAG
                        </div>
                        <div class="text-gray-300 leading-relaxed">
                            A SAG <b>${worstSag}</b> responde por <b class="text-rose-400">${maxDetrPct.toFixed(1)}%</b> de todos os detratores do filtro selecionado no período.
                        </div>
                    </div>

                    <div class="bg-background p-4 rounded-xl border border-border flex flex-col gap-2 shadow">
                        <div class="font-bold text-indigo-400 flex items-center gap-2 border-b border-border pb-2">
                            <i class="fa-solid fa-ranking-star"></i> 2. Disparidade de Performance
                        </div>
                        <div class="text-gray-300 leading-relaxed">
                            Líder: <b>${bestGrp}</b> (<b class="text-emerald-400">${bestGrpScore} pts</b>) vs Menor: <b>${worstGrp}</b> (<b class="text-rose-400">${worstGrpScore} pts</b>). Amplitude de <b class="text-amber-30