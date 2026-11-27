<div id="painel-root" class="flex flex-col gap-5 min-w-0">
    <!-- Engine writes its tab buttons here; navigation is shown in the app sidebar. -->
    <div id="nav-tabs" class="hidden" aria-hidden="true"></div>

    <main class="flex flex-col gap-5 w-full min-w-0">
        <!-- Cabeçalho Superior Limpo (Fora da caixa) -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-1 pt-1">
            <h1 class="text-xl md:text-2xl font-extrabold tracking-tight text-foreground uppercase">
                PAINEL QUALIDADE - <span id="active-tab-label" class="text-gradient-brand">NPS</span>
            </h1>

            <div id="top-header-actions" class="flex flex-wrap items-center gap-2.5">
                <button id="btn-toggle-insights" onclick="toggleInsightsAccordion()" class="btn-brand text-xs px-4 py-2.5">
                    <i class="fa-solid fa-lightbulb"></i>
                    <span>Insights</span>
                    <i id="icon-accordion-arrow" class="fa-solid fa-chevron-down text-[10px] transition-transform duration-300"></i>
                </button>
            </div>
        </div>

        <!-- Faixa Unificada com 6 Cards Lado a Lado -->
        <section class="flex flex-col gap-2.5">
            <div class="flex items-center justify-between px-1">
                <span class="text-[11px] font-extrabold text-primary-soft uppercase tracking-wider flex items-center gap-2">
                    <i class="fa-solid fa-gauge-high"></i> Indicadores Consolidados &amp; Zonas de Eficiência
                </span>
                <span id="header-zones-badge" class="hidden text-muted-foreground text-[10px] bg-surface-deep px-2.5 py-1 rounded-lg font-black"></span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
                <!-- Card 1: Mês Recorde (Meta) -->
                <div class="glass-panel p-4 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">Mês recorde (meta)</span>
                        <span class="grid place-items-center w-8 h-8 rounded-full bg-amber-400/15 text-amber-300 shrink-0">
                            <i class="fa-solid fa-trophy text-xs"></i>
                        </span>
                    </div>
                    <div>
                        <div id="kpi-best-month" class="text-lg font-black text-amber-200 tracking-tight leading-snug">—</div>
                        <div class="text-[10px] font-medium text-muted-foreground mt-1">Melhor marca histórica</div>
                    </div>
                </div>

                <!-- Card 2: NPS Geral (Filtrado) -->
                <div class="glass-panel p-4 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                        <span id="kpi-label" class="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">NPS GERAL (FILTRADO)</span>
                        <span class="grid place-items-center w-8 h-8 rounded-full bg-primary/15 text-primary-soft shrink-0">
                            <i class="fa-solid fa-chart-simple text-xs"></i>
                        </span>
                    </div>
                    <div>
                        <div id="kpi-total-score" class="text-2xl font-black text-success tracking-tight leading-none">0 pts</div>
                        <div class="text-[10px] font-medium text-muted-foreground mt-1.5">Recorte ativo selecionado</div>
                    </div>
                </div>

                <!-- Card 3: Excelência (76–100) -->
                <div id="zone-card-exc" class="glass-panel p-4 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">Excelência (76–100)</span>
                        <span class="grid place-items-center w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-400 shrink-0">
                            <i class="fa-solid fa-award text-xs"></i>
                        </span>
                    </div>
                    <div>
                        <div id="zone-exc-main" class="text-lg font-black text-foreground tracking-tight leading-snug">—</div>
                        <div id="zone-exc-sub" class="text-[10px] font-semibold text-emerald-400/90 mt-1">—</div>
                    </div>
                </div>

                <!-- Card 4: Qualidade (51–75) -->
                <div id="zone-card-qual" class="glass-panel p-4 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] font-extrabold uppercase tracking-wider text-blue-400">Qualidade (51–75)</span>
                        <span class="grid place-items-center w-8 h-8 rounded-full bg-blue-500/15 text-blue-400 shrink-0">
                            <i class="fa-solid fa-circle-check text-xs"></i>
                        </span>
                    </div>
                    <div>
                        <div id="zone-qual-main" class="text-lg font-black text-foreground tracking-tight leading-snug">—</div>
                        <div id="zone-qual-sub" class="text-[10px] font-semibold text-blue-400/90 mt-1">—</div>
                    </div>
                </div>

                <!-- Card 5: Aperfeiçoamento (1–50) -->
                <div id="zone-card-aperf" class="glass-panel p-4 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">Aperfeiçoamento (1–50)</span>
                        <span class="grid place-items-center w-8 h-8 rounded-full bg-amber-500/15 text-amber-400 shrink-0">
                            <i class="fa-solid fa-sliders text-xs"></i>
                        </span>
                    </div>
                    <div>
                        <div id="zone-aperf-main" class="text-lg font-black text-foreground tracking-tight leading-snug">—</div>
                        <div id="zone-aperf-sub" class="text-[10px] font-semibold text-amber-400/90 mt-1">—</div>
                    </div>
                </div>

                <!-- Card 6: Crítica (-100 a 0) -->
                <div id="zone-card-crit" class="glass-panel p-4 flex flex-col justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] font-extrabold uppercase tracking-wider text-rose-400">Crítica (-100 a 0)</span>
                        <span class="grid place-items-center w-8 h-8 rounded-full bg-rose-500/15 text-rose-400 shrink-0">
                            <i class="fa-solid fa-triangle-exclamation text-xs"></i>
                        </span>
                    </div>
                    <div>
                        <div id="zone-crit-main" class="text-lg font-black text-foreground tracking-tight leading-snug">—</div>
                        <div id="zone-crit-sub" class="text-[10px] font-semibold text-rose-400/90 mt-1">—</div>
                    </div>
                </div>
            </div>
        </section>

        <div id="insights-cascade-container" class="glass-panel transition-max-h max-h-0 opacity-0 overflow-hidden !p-0 flex flex-col gap-4">
            <div class="p-5 flex items-center justify-between">
                <div class="flex items-center gap-2 text-sm font-bold text-foreground">
                    <i class="fa-solid fa-brain text-primary-soft"></i>
                    <span>Hub de Inteligência Operacional — <span id="insight-tab-indicator" class="text-gradient-brand">NPS</span></span>
                </div>
                <button onclick="toggleInsightsAccordion()" class="btn-ghost-glass text-xs px-3 py-1.5">
                    <i class="fa-solid fa-angle-up"></i> Recolher
                </button>
            </div>
            <div class="p-5 pt-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs" id="insights-content-wrapper"></div>
        </div>

        <section id="filters-panel" class="glass-panel p-4 md:p-5 flex flex-col gap-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                    <span class="grid place-items-center w-8 h-8 rounded-xl bg-primary/15 text-primary-soft"><i class="fa-solid fa-sliders text-xs"></i></span>
                    <div>
                        <h2 class="text-sm font-bold text-foreground">Filtros</h2>
                        <p class="text-[10px] text-muted-foreground">Período, recorte operacional e busca</p>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <button onclick="clearAllFilters()" class="btn-ghost-glass text-[11px] px-3 py-1.5">
                        <i class="fa-solid fa-rotate-left text-[10px]"></i> Limpar
                    </button>
                    <button onclick="var b=document.getElementById('filters-body');b.classList.toggle('is-collapsed');this.querySelector('i').classList.toggle('rotate-180')" class="btn-ghost-glass text-[11px] px-3 py-1.5" aria-label="Mostrar ou ocultar filtros">
                        <i class="fa-solid fa-chevron-up text-[10px] transition-transform duration-300"></i>
                    </button>
                </div>
            </div>

            <div id="filters-body" class="collapsible">
                <div class="flex flex-col gap-4">
                    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.2fr_1.4fr_1fr] gap-3">
                        <div>
                            <span class="field-label"><i class="fa-regular fa-calendar-days mr-1"></i> Intervalo de datas</span>
                            <div class="grid grid-cols-2 gap-2">
                                <input type="date" id="date-start" aria-label="Data inicial" onchange="renderTable()" class="field-input">
                                <input type="date" id="date-end" aria-label="Data final" onchange="renderTable()" class="field-input">
                            </div>
                        </div>
                        <div id="period-selector-wrapper">
                            <span class="field-label"><i class="fa-solid fa-clock-rotate-left mr-1"></i> Período</span>
                            <div class="flex flex-wrap items-center gap-2 text-xs">
                                <select id="select-tipo-periodo" onchange="onTipoPeriodoChange(this.value)" class="field-input !w-auto">
                                    <option value="Mensal">Mensal</option>
                                    <option value="Quarter">Quarter</option>
                                    <option value="Semestral">Semestral</option>
                                    <option value="Anual">Anual</option>
                                </select>
                                <div id="sub-periodo-container" class="flex items-center gap-2"></div>
                            </div>
                        </div>
                        <div>
                            <span class="field-label"><i class="fa-solid fa-magnifying-glass mr-1"></i> Agente</span>
                            <input type="text" id="agent-search-input" oninput="renderTable()" placeholder="Buscar agente ou BP..." class="field-input">
                        </div>
                    </div>
                    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7 gap-3 text-xs" id="filters-container"></div>
                </div>
            </div>
        </section>

        <section class="glass-panel p-4 md:p-6 flex-1 flex flex-col gap-4 min-w-0">
            <div class="flex flex-wrap items-center gap-2 pb-3">
                <button id="btn-back-panel" onclick="goBackPanel()" class="hidden btn-ghost-glass text-xs px-3.5 py-2">
                    <i class="fa-solid fa-arrow-left text-[10px]"></i> Voltar
                </button>
                <div id="breadcrumb-container" class="flex items-center gap-2 text-xs font-bold bg-surface-deep px-3.5 py-2 rounded-xl"></div>
                <button id="btn-clear-sort" onclick="clearSortRules()" class="hidden bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs px-3 py-2 rounded-xl font-bold inline-flex items-center gap-1">
                    <i class="fa-solid fa-arrow-down-short-wide text-[10px]"></i> Limpar classificação
                </button>
            </div>

            <div id="main-content-area" class="flex-1 flex flex-col gap-6 overflow-hidden"></div>
        </section>
    </main>

    <!-- Modais -->
    <div id="sag-modal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-4" onclick="closeSagModal()">
        <div class="glass-strong rounded-2xl p-6 max-w-md w-full flex flex-col gap-4" onclick="event.stopPropagation()">
            <div class="flex justify-between items-center pb-3">
                <h3 class="text-base font-bold text-foreground flex items-center gap-2">
                    <i class="fa-solid fa-layer-group text-primary-soft"></i> SAG: <span id="modal-sag-title" class="text-gradient-brand"></span>
                </h3>
                <button onclick="closeSagModal()" class="text-muted-foreground hover:text-foreground" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="flex flex-col gap-2">
                <button onclick="actionOpenSupervisors()" class="flex items-center justify-between p-3 rounded-xl bg-secondary hover:bg-primary/15 text-xs font-bold text-left group">
                    <div>
                        <div class="text-foreground">Ver supervisores da SAG</div>
                        <div class="text-[10px] text-muted-foreground font-normal">Lista os supervisores vinculados a esta SAG</div>
                    </div>
                    <i class="fa-solid fa-chevron-right text-muted-foreground group-hover:text-primary-soft"></i>
                </button>
                <button onclick="actionOpenAgentesGeral()" class="flex items-center justify-between p-3 rounded-xl bg-secondary hover:bg-primary/15 text-xs font-bold text-left group">
                    <div>
                        <div class="text-foreground">Ver agentes geral</div>
                        <div class="text-[10px] text-muted-foreground font-normal">Abre todos os agentes diretos desta SAG</div>
                    </div>
                    <i class="fa-solid fa-chevron-right text-muted-foreground group-hover:text-primary-soft"></i>
                </button>
                <button onclick="actionOpenComparativo()" class="flex items-center justify-between p-3 rounded-xl bg-secondary hover:bg-primary/15 text-xs font-bold text-left group">
                    <div>
                        <div class="text-foreground">Abrir comparativo lado a lado</div>
                        <div class="text-[10px] text-muted-foreground font-normal">Compara a performance entre períodos da SAG</div>
                    </div>
                    <i class="fa-solid fa-code-compare text-muted-foreground group-hover:text-primary-soft"></i>
                </button>
            </div>
        </div>
    </div>

    <div id="supervisor-modal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-4" onclick="closeSupervisorModal()">
        <div class="glass-strong rounded-2xl p-6 max-w-md w-full flex flex-col gap-4" onclick="event.stopPropagation()">
            <div class="flex justify-between items-center pb-3">
                <h3 class="text-base font-bold text-foreground flex items-center gap-2">
                    <i class="fa-solid fa-user-tie text-primary-soft"></i> Supervisor: <span id="modal-sup-title" class="text-gradient-brand"></span>
                </h3>
                <button onclick="closeSupervisorModal()" class="text-muted-foreground hover:text-foreground" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="flex flex-col gap-2">
                <button onclick="actionOpenAgentesSupervisor()" class="flex items-center justify-between p-3 rounded-xl bg-secondary hover:bg-primary/15 text-xs font-bold text-left group">
                    <div>
                        <div class="text-foreground">Ver agentes da equipe</div>
                        <div class="text-[10px] text-muted-foreground font-normal">Lista todos os agentes sob gestão deste supervisor</div>
                    </div>
                    <i class="fa-solid fa-chevron-right text-muted-foreground group-hover:text-primary-soft"></i>
                </button>
                <button onclick="actionOpenComparativoEquipe()" class="flex items-center justify-between p-3 rounded-xl bg-secondary hover:bg-primary/15 text-xs font-bold text-left group">
                    <div>
                        <div class="text-foreground">Comparativo da equipe (agentes)</div>
                        <div class="text-[10px] text-muted-foreground font-normal">Compara a performance dos agentes desta equipe entre períodos</div>
                    </div>
                    <i class="fa-solid fa-code-compare text-muted-foreground group-hover:text-primary-soft"></i>
                </button>
            </div>
        </div>
    </div>

    <div id="agent-modal" class="hidden fixed inset-0 bg-black/60 backdrop-blur-md z-[60] flex items-center justify-center p-4" onclick="closeAgentModal()">
        <div class="glass-strong rounded-2xl p-6 max-w-md w-full flex flex-col gap-4" onclick="event.stopPropagation()">
            <div class="flex justify-between items-center pb-3">
                <h3 class="text-base font-bold text-foreground flex items-center gap-2">
                    <i class="fa-solid fa-user-gear text-primary-soft"></i> Agente: <span id="modal-agent-title" class="text-gradient-brand"></span>
                </h3>
                <button onclick="closeAgentModal()" class="text-muted-foreground hover:text-foreground" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="flex flex-col gap-2">
                <button onclick="actionToggleExpandAgent()" class="flex items-center justify-between p-3 rounded-xl bg-secondary hover:bg-primary/15 text-xs font-bold text-left group">
                    <div>
                        <div class="text-foreground">Ver quartis por KPI (em cascata)</div>
                        <div class="text-[10px] text-muted-foreground font-normal">Abre detalhamento de Corte, Rechamada, Transf. e NPS</div>
                    </div>
                    <i class="fa-solid fa-layer-group text-muted-foreground group-hover:text-primary-soft"></i>
                </button>
                <button onclick="actionOpenComparativoAgente()" class="flex items-center justify-between p-3 rounded-xl bg-secondary hover:bg-primary/15 text-xs font-bold text-left group">
                    <div>
                        <div class="text-foreground">Comparativo temporal do agente</div>
                        <div class="text-[10px] text-muted-foreground font-normal">Compara a evolução do próprio agente mês a mês</div>
                    </div>
                    <i class="fa-solid fa-code-compare text-muted-foreground group-hover:text-primary-soft"></i>
                </button>
            </div>
        </div>
    </div>

    <div id="enhanced-export-root" style="display:none"></div>
</div>