/*
- Tailwind v4 entry: config lives here, with no tailwind.config.js or PostCSS plugin.
- Keep every @import in this top block. Web fonts load via <link> in src/routes/__root.tsx.
 */
@import "tailwindcss" source(none);
@source "../src";
@source not "../src/server/painel-data";
@import "tw-animate-css";

@custom-variant dark (&:where(.dark, .dark *, [data-theme="dark"], [data-theme="dark"] *));

@source inline("md:grid-cols-{1,2,3}");

@theme inline {
  --font-sans: "DM Sans", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Sora", "DM Sans", ui-sans-serif, system-ui, sans-serif;
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 2px);
  --radius-2xl: calc(var(--radius) + 4px);
  --radius-3xl: calc(var(--radius) + 6px);
  --radius-4xl: calc(var(--radius) + 8px);

  /* Identidade Oficial LATAM */
  --color-latam-indigo: var(--latam-indigo);
  --color-latam-indigo-dark: var(--latam-indigo-dark);
  --color-latam-indigo-light: var(--latam-indigo-light);
  --color-latam-coral: var(--latam-coral);
  --color-latam-coral-dark: var(--latam-coral-dark);
  --color-latam-coral-light: var(--latam-coral-light);

  /* Tokens Semânticos do Sistema */
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-strong: var(--primary-strong);
  --color-primary-soft: var(--primary-soft);
  --color-brand-indigo: var(--brand-indigo);
  --color-brand-violet: var(--brand-violet);
  --color-surface-hover: var(--surface-hover);
  --color-surface-deep: var(--surface-deep);
  --color-success: var(--success);
  --color-highlight: var(--highlight);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-ring-offset-background: var(--background);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
}

/* ==================== TEMA CLARO (Padrão: LATAM Indigo #1B0088 + Coral #ED1550 + Glass) ==================== */
:root,
:root.light,
[data-theme="light"] {
  --radius: 0.75rem;
  --ease-smooth: cubic-bezier(0.22, 0.7, 0.2, 1);

  --latam-indigo: #1B0088;
  --latam-indigo-dark: #12005C;
  --latam-indigo-light: #9177F8;
  --latam-coral: #ED1550;
  --latam-coral-dark: #B40E3B;
  --latam-coral-light: #FF5C87;

  --app-base: #F3F4F8;
  --background: rgba(243, 244, 248, 0.84);
  --foreground: #171526;
  --card: rgba(255, 255, 255, 0.80);
  --card-foreground: #171526;
  --popover: rgba(255, 255, 255, 0.96);
  --popover-foreground: #171526;

  --primary: #ED1550;
  --primary-strong: #B40E3B;
  --primary-soft: #1B0088;
  --primary-foreground: #FFFFFF;
  --brand-indigo: #1B0088;
  --brand-violet: #4930C2;

  --secondary: rgba(255, 255, 255, 0.86);
  --secondary-foreground: #171526;
  --surface-hover: rgba(240, 238, 252, 0.95);
  --surface-deep: rgba(255, 255, 255, 0.90);
  --success: #0A6E43;
  --highlight: #1B0088;
  --muted: rgba(236, 238, 245, 0.82);
  --muted-foreground: #334155;
  --accent: rgba(235, 232, 250, 0.92);
  --accent-foreground: #1B0088;
  --destructive: #C80E41;
  --destructive-foreground: #FFFFFF;

  --border: rgba(23, 21, 38, 0.14);
  --input: #CBD5E1;
  --ring: #1B0088;

  --sidebar: rgba(27, 0, 136, 0.92);
  --sidebar-foreground: #FFFFFF;
  --sidebar-primary: #ED1550;
  --sidebar-primary-foreground: #FFFFFF;
  --sidebar-accent: rgba(255, 255, 255, 0.16);
  --sidebar-accent-foreground: #FFFFFF;
  --sidebar-border: rgba(255, 255, 255, 0.18);
  --sidebar-ring: #9177F8;

  --chart-1: #1E293B;
  --chart-2: #ED1550;
  --chart-3: #0A6E43;
  --chart-4: #9E5E00;
  --chart-5: #334155;

  --print-background: #FFFFFF;
  --print-foreground: #171526;
  --print-border: #DFE2EC;

  --wallpaper-image: url("/src/assets/hero-wing-twilight.jpg");
  --wallpaper-opacity: 0.20;
  --wallpaper-overlay:
    radial-gradient(960px 580px at 88% -8%, rgba(237, 21, 80, 0.08), transparent 60%),
    radial-gradient(920px 600px at -8% 18%, rgba(27, 0, 136, 0.14), transparent 65%),
    linear-gradient(180deg, rgba(243, 244, 248, 0.78) 0%, rgba(236, 238, 245, 0.88) 100%);
  --gradient-brand: linear-gradient(135deg, #ED1550 0%, #B40E3B 100%);
  --gradient-latam-brand: linear-gradient(90deg, #1B0088 0%, #ED1550 100%);
  --gradient-hero-fade: linear-gradient(90deg, rgba(243, 244, 248, 0.92) 0%, rgba(243, 244, 248, 0.68) 48%, rgba(243, 244, 248, 0.22) 100%);
  --shadow-glass: 0 12px 28px -14px rgba(23, 21, 38, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.82);
  --shadow-brand: 0 10px 24px -10px rgba(237, 21, 80, 0.34);
  --skeleton-base: rgba(23, 21, 38, 0.07);
  --skeleton-highlight: rgba(27, 0, 136, 0.12);
  --date-icon-bg: #1B0088;
}

/* ==================== TEMA ESCURO (.dark e [data-theme="dark"]) ==================== */
:root.dark,
[data-theme="dark"] {
  --latam-indigo: #1B0088;
  --latam-indigo-dark: #0E0829;
  --latam-indigo-light: #9177F8;
  --latam-coral: #ED1550;
  --latam-coral-dark: #B40E3B;
  --latam-coral-light: #FF5C87;

  --app-base: #080417;
  --background: rgba(8, 4, 23, 0.76);
  --foreground: #F4F3FA;
  --card: rgba(18, 12, 51, 0.72);
  --card-foreground: #F4F3FA;
  --popover: rgba(18, 12, 51, 0.94);
  --popover-foreground: #F4F3FA;

  --primary: #ED1550;
  --primary-strong: #B40E3B;
  --primary-soft: #9177F8;
  --primary-foreground: #FFFFFF;
  --brand-indigo: #9177F8;
  --brand-violet: #B8A6FF;

  --secondary: rgba(24, 16, 66, 0.76);
  --secondary-foreground: #F4F3FA;
  --surface-hover: rgba(34, 23, 94, 0.86);
  --surface-deep: rgba(13, 8, 36, 0.84);
  --success: #34D399;
  --highlight: #9177F8;
  --muted: rgba(28, 19, 77, 0.72);
  --muted-foreground: #A7A2C4;
  --accent: rgba(30, 21, 82, 0.84);
  --accent-foreground: #C7B9FF;
  --destructive: #FF6B93;
  --destructive-foreground: #FFFFFF;

  --border: rgba(145, 119, 248, 0.22);
  --input: rgba(145, 119, 248, 0.30);
  --ring: #9177F8;

  --sidebar: rgba(14, 8, 41, 0.82);
  --sidebar-foreground: #F4F3FA;
  --sidebar-primary: #ED1550;
  --sidebar-primary-foreground: #FFFFFF;
  --sidebar-accent: rgba(30, 21, 82, 0.82);
  --sidebar-accent-foreground: #F4F3FA;
  --sidebar-border: rgba(145, 119, 248, 0.22);
  --sidebar-ring: #9177F8;

  --chart-1: #9177F8;
  --chart-2: #FF4D7D;
  --chart-3: #34D399;
  --chart-4: #FBBF24;
  --chart-5: #C7B9FF;

  --print-background: #FFFFFF;
  --print-foreground: #171526;
  --print-border: #DFE2EC;

  --wallpaper-image: url("/src/assets/hero-wing-twilight.jpg");
  --wallpaper-opacity: 0.22;
  --wallpaper-overlay:
    radial-gradient(960px 580px at 88% -8%, rgba(237, 21, 80, 0.16), transparent 60%),
    radial-gradient(920px 600px at -8% 18%, rgba(145, 119, 248, 0.24), transparent 65%),
    linear-gradient(180deg, rgba(8, 4, 23, 0.74) 0%, rgba(8, 4, 23, 0.88) 100%);
  --gradient-brand: linear-gradient(135deg, #ED1550 0%, #B40E3B 100%);
  --gradient-latam-brand: linear-gradient(90deg, #9177F8 0%, #ED1550 100%);
  --gradient-hero-fade: linear-gradient(90deg, rgba(8, 4, 23, 0.90) 0%, rgba(8, 4, 23, 0.62) 48%, rgba(8, 4, 23, 0.20) 100%);
  --shadow-glass: 0 16px 38px -18px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.09);
  --shadow-brand: 0 10px 24px -10px rgba(237, 21, 80, 0.50);
  --skeleton-base: rgba(255, 255, 255, 0.065);
  --skeleton-highlight: rgba(145, 119, 248, 0.16);
  --date-icon-bg: rgba(145, 119, 248, 0.28);
}

@layer base {
  *,
  *::after,
  *::before,
  *::backdrop {
    border-color: var(--color-border);
  }

  html {
    background-color: var(--app-base);
    font-variant-numeric: tabular-nums;
  }

  body {
    min-height: 100vh;
    background-color: var(--app-base);
    color: var(--foreground);
    font-family: var(--font-sans);
    font-variant-numeric: tabular-nums;
    transition: background-color 0.2s ease, color 0.2s ease;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  h1,
  h2,
  h3 {
    font-family: var(--font-display);
  }

  :is(a, button, input, select, textarea, [tabindex]):focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
  }
}

/* ==================== WALLPAPER & GLASSMORFISMO ==================== */
.app-wallpaper {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  background-image: var(--wallpaper-image);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  opacity: var(--wallpaper-opacity);
}

.app-wallpaper-tint {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  background: var(--wallpaper-overlay);
}

.hero-fade {
  background: var(--gradient-hero-fade);
}

.latam-brand-text {
  background: var(--gradient-latam-brand);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* ==================== SKELETON SCREEN ==================== */
@keyframes skeleton-shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

.skeleton-shimmer {
  background: linear-gradient(
    90deg,
    var(--skeleton-base) 25%,
    var(--skeleton-highlight) 50%,
    var(--skeleton-base) 75%
  );
  background-size: 220% 100%;
  animation: skeleton-shimmer 1.65s var(--ease-smooth) infinite;
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-shimmer {
    animation: none;
    background: var(--skeleton-base);
  }
}

@utility glass-panel {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 1rem;
  box-shadow: var(--shadow-glass);
  backdrop-filter: blur(20px) saturate(165%);
  -webkit-backdrop-filter: blur(20px) saturate(165%);
}

@utility glass-strong {
  background: var(--popover);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-glass);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
}

@utility eyebrow {
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: var(--primary-soft);
}

@utility stat-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.65rem 0.9rem;
  border-radius: 0.9rem;
  background: var(--surface-deep);
  border: 1px solid var(--border);
  backdrop-filter: blur(12px);
  font-variant-numeric: tabular-nums;
}

@utility field-label {
  display: block;
  margin-bottom: 0.35rem;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted-foreground);
}

@utility field-input {
  width: 100%;
  border-radius: 0.75rem;
  border: 1px solid var(--input);
  background: var(--surface-deep);
  padding: 0.5rem 0.75rem;
  font-size: 0.75rem;
  color: var(--foreground);
  outline: none;
  transition: border-color 150ms var(--ease-smooth), background-color 150ms var(--ease-smooth);
  &::placeholder {
    color: var(--muted-foreground);
    opacity: 0.85;
  }
  &:focus {
    border-color: var(--ring);
  }
}

@utility btn-brand {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-radius: 0.75rem;
  background: var(--gradient-brand);
  color: var(--primary-foreground);
  font-weight: 700;
  box-shadow: var(--shadow-brand);
  cursor: pointer;
  transition: transform 150ms var(--ease-smooth), filter 150ms var(--ease-smooth);
  &:hover {
    filter: brightness(1.06);
  }
  &:active {
    transform: scale(0.99);
  }
}

@utility btn-ghost-glass {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border-radius: 0.75rem;
  border: 1px solid var(--border);
  background: var(--secondary);
  color: var(--foreground);
  font-weight: 600;
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  cursor: pointer;
  transition: background-color 150ms var(--ease-smooth), border-color 150ms var(--ease-smooth);
  &:hover {
    background: var(--surface-hover);
  }
}

@utility btn-google {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 0 14px;
  height: 44px;
  border-radius: 0.75rem;
  background: #131314;
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #F5F5F7;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 150ms var(--ease-smooth), filter 150ms var(--ease-smooth);
  &:hover {
    filter: brightness(1.12);
  }
}

/* ==================== AJUSTES ESPECÍFICOS DO MODO CLARO ==================== */
:root.light aside,
[data-theme="light"] aside {
  color: #FFFFFF;
}

:root.light aside a,
:root.light aside button,
[data-theme="light"] aside a,
[data-theme="light"] aside button {
  color: #FFFFFF;
}

:root.light aside .text-muted-foreground,
[data-theme="light"] aside .text-muted-foreground {
  color: rgba(255, 255, 255, 0.84) !important;
}

:root.light aside .bg-secondary\/90,
:root.light aside .bg-secondary,
[data-theme="light"] aside .bg-secondary\/90,
[data-theme="light"] aside .bg-secondary {
  background-color: rgba(255, 255, 255, 0.16) !important;
  color: #FFFFFF !important;
}

:root.light aside .bg-secondary\/45,
:root.light aside .bg-secondary\/40,
[data-theme="light"] aside .bg-secondary\/45,
[data-theme="light"] aside .bg-secondary\/40 {
  background-color: rgba(255, 255, 255, 0.12) !important;
  color: #FFFFFF !important;
}

:root.light aside .bg-card,
[data-theme="light"] aside .bg-card {
  background-color: rgba(255, 255, 255, 0.20) !important;
  color: #FFFFFF !important;
}

:root.light #kpi-best-month,
[data-theme="light"] #kpi-best-month {
  color: #9E5E00;
}

:root.light #zone-card-aperf span.text-amber-400,
:root.light #zone-card-aperf div.text-amber-400\/90,
:root.light #zone-card-aperf span.text-amber-300,
:root.light #zone-aperf-sub,
[data-theme="light"] #zone-card-aperf span.text-amber-400,
[data-theme="light"] #zone-card-aperf div.text-amber-400\/90,
[data-theme="light"] #zone-card-aperf span.text-amber-300,
[data-theme="light"] #zone-aperf-sub {
  color: #9E5E00 !important;
}

:root.light #zone-card-crit span.text-rose-400,
:root.light #zone-card-crit div.text-rose-400\/90,
:root.light #zone-card-crit span.text-red-400,
:root.light #zone-crit-sub,
[data-theme="light"] #zone-card-crit span.text-rose-400,
[data-theme="light"] #zone-card-crit div.text-rose-400\/90,
[data-theme="light"] #zone-card-crit span.text-red-400,
[data-theme="light"] #zone-crit-sub {
  color: #C80E41 !important;
}

:root.light #filters-body label,
:root.light #filters-body .field-label,
[data-theme="light"] #filters-body label,
[data-theme="light"] #filters-body .field-label {
  color: #334155;
}

:root.light #filters-body button[onclick*="toggleDropdown"],
:root.light #filters-body select,
:root.light #filters-body input[type="text"],
:root.light #filters-body input[type="date"],
[data-theme="light"] #filters-body button[onclick*="toggleDropdown"],
[data-theme="light"] #filters-body select,
[data-theme="light"] #filters-body input[type="text"],
[data-theme="light"] #filters-body input[type="date"] {
  background-color: #FFFFFF;
  border: 1px solid #CBD5E1;
  color: #171526;
}

:root.light #filters-body button[onclick*="toggleDropdown"] span[id^="label-"],
[data-theme="light"] #filters-body button[onclick*="toggleDropdown"] span[id^="label-"] {
  color: #1E293B;
  font-weight: 700;
}

:root.light #filters-body button[onclick*="toggleDropdown"] i.fa-chevron-down,
[data-theme="light"] #filters-body button[onclick*="toggleDropdown"] i.fa-chevron-down {
  color: #1E293B !important;
}

/* Pré-filtros e gráfico no modo claro */
:root.light #main-content-area button[onclick*="applyPreFilter"],
[data-theme="light"] #main-content-area button[onclick*="applyPreFilter"] {
  color: #1E293B !important;
  font-weight: 700;
  border: 1px solid #CBD5E1;
  background-color: #FFFFFF;
}

:root.light #main-content-area button[onclick*="applyPreFilter"].bg-primary,
[data-theme="light"] #main-content-area button[onclick*="applyPreFilter"].bg-primary {
  color: #FFFFFF !important;
  border-color: #ED1550;
  background-color: #ED1550;
}

:root.light #main-content-area h4,
[data-theme="light"] #main-content-area h4 {
  color: #1E293B !important;
}

/* Tabela MOTIVOS DE CONTATO no modo claro */
:root.light #below-filters-tables-grid tbody tr td:first-child,
[data-theme="light"] #below-filters-tables-grid tbody tr td:first-child {
  color: #09090B !important;
  font-weight: 700 !important;
}

:root.light #below-filters-tables-grid tbody tr td.text-gray-300,
:root.light #below-filters-tables-grid tbody tr td.text-gray-400,
:root.light #below-filters-tables-grid tbody tr td.text-white,
[data-theme="light"] #below-filters-tables-grid tbody tr td.text-gray-300,
[data-theme="light"] #below-filters-tables-grid tbody tr td.text-gray-400,
[data-theme="light"] #below-filters-tables-grid tbody tr td.text-white {
  color: #1E293B !important;
  font-weight: 700 !important;
}

/* Tabela principal (SAG e colunas numéricas) no modo claro */
:root.light #main-content-area tbody tr td:first-child,
[data-theme="light"] #main-content-area tbody tr td:first-child {
  color: #1E293B !important;
  font-weight: 700 !important;
}

:root.light #main-content-area tbody tr td,
:root.light #main-content-area tfoot tr td,
[data-theme="light"] #main-content-area tbody tr td,
[data-theme="light"] #main-content-area tfoot tr td {
  font-weight: 800 !important;
}

:root.light #main-content-area tbody tr td.text-gray-300,
:root.light #main-content-area tbody tr td.text-gray-400,
:root.light #main-content-area tfoot tr td.text-gray-300,
[data-theme="light"] #main-content-area tbody tr td.text-gray-300,
[data-theme="light"] #main-content-area tbody tr td.text-gray-400,
[data-theme="light"] #main-content-area tfoot tr td.text-gray-300 {
  color: #1E293B !important;
  font-weight: 800 !important;
}

:root.light #main-content-area tbody tr td.text-yellow-400,
:root.light #main-content-area tfoot tr td.text-yellow-400,
[data-theme="light"] #main-content-area tbody tr td.text-yellow-400,
[data-theme="light"] #main-content-area tfoot tr td.text-yellow-400 {
  color: #9E5E00 !important;
  font-weight: 800 !important;
}

:root.light #main-content-area tbody tr td.text-red-400,
:root.light #main-content-area tfoot tr td.text-red-400,
[data-theme="light"] #main-content-area tbody tr td.text-red-400,
[data-theme="light"] #main-content-area tfoot tr td.text-red-400 {
  color: #C80E41 !important;
  font-weight: 800 !important;
}

:root.light #main-content-area tbody tr td.text-green-400,
:root.light #main-content-area tfoot tr td.text-green-400,
[data-theme="light"] #main-content-area tbody tr td.text-green-400,
[data-theme="light"] #main-content-area tfoot tr td.text-green-400 {
  color: #0A6E43 !important;
  font-weight: 800 !important;
}

/* ==================== FILTROS, RECOLHER/EXPANDIR E ÍCONE DE DATA ==================== */
#filters-panel {
  position: relative;
  z-index: 30;
  overflow: visible !important;
  border-radius: 1.15rem;
  border: 1px solid var(--border);
}

@layer components {
  #filters-body {
    position: relative;
    z-index: 30;
    display: block;
    overflow: visible;
  }

  #filters-body.is-collapsed {
    display: none;
  }
}

#filters-body .dropdown-wrapper {
  position: relative;
  z-index: 35;
}

#filters-body .dropdown-wrapper:focus-within,
#filters-body .dropdown-wrapper.is-open {
  z-index: 60;
}

#filters-body .dropdown-menu,
#filters-body [id^="dropdown-"] {
  position: absolute;
  z-index: 90 !important;
  border-radius: 0.85rem;
  border: 1px solid var(--border);
  background: var(--popover);
  box-shadow: 0 20px 44px -14px rgba(23, 21, 38, 0.24);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
}

input[type="date"].field-input,
#date-start,
#date-end {
  color-scheme: dark;
  min-height: 2.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.8rem;
  border: 1px solid var(--input);
  background: var(--surface-deep);
  color: var(--foreground);
  font-variant-numeric: tabular-nums;
  transition: border-color 150ms var(--ease-smooth), box-shadow 150ms var(--ease-smooth), background-color 150ms var(--ease-smooth);
}

:root.light input[type="date"].field-input,
:root.light #date-start,
:root.light #date-end,
[data-theme="light"] input[type="date"].field-input,
[data-theme="light"] #date-start,
[data-theme="light"] #date-end {
  color-scheme: light;
  background: #FFFFFF;
  border-color: #CBD5E1;
}

input[type="date"].field-input:focus,
#date-start:focus,
#date-end:focus {
  border-color: var(--ring);
  box-shadow: 0 0 0 3px rgba(27, 0, 136, 0.16);
}

input[type="date"].field-input::-webkit-calendar-picker-indicator,
#date-start::-webkit-calendar-picker-indicator,
#date-end::-webkit-calendar-picker-indicator {
  cursor: pointer;
  width: 1.15rem;
  height: 1.15rem;
  padding: 0.2rem;
  border-radius: 0.45rem;
  background-color: var(--date-icon-bg);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23FFFFFF' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect width='18' height='18' x='3' y='4' rx='2' ry='2'/%3E%3Cline x1='16' x2='16' y1='2' y2='6'/%3E%3Cline x1='8' x2='8' y1='2' y2='6'/%3E%3Cline x1='3' x2='21' y1='10' y2='10'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: center;
  background-size: 14px 14px;
  color: transparent;
  opacity: 1;
  transition: transform 150ms ease, background-color 150ms ease;
}

input[type="date"].field-input::-webkit-calendar-picker-indicator:hover,
#date-start::-webkit-calendar-picker-indicator:hover,
#date-end::-webkit-calendar-picker-indicator:hover {
  transform: scale(1.06);
  filter: brightness(1.15);
}

.painel-spinner {
  width: 2rem;
  height: 2rem;
  border-radius: 9999px;
  border: 3px solid var(--border);
  border-top-color: var(--primary);
  animation: painel-spin 0.8s linear infinite;
}

@keyframes painel-spin {
  to {
    transform: rotate(360deg);
  }
}

@media print {
  .app-wallpaper,
  .app-wallpaper-tint,
  nav,
  aside,
  #enhanced-export-root,
  #enhanced-export-button,
  #btn-toggle-insights,
  .enhanced-btn,
  #filters-panel {
    display: none !important;
  }

  .glass-panel,
  .enhanced-card {
    break-inside: avoid;
    background: var(--print-background) !important;
    color: var(--print-foreground) !important;
    border: 1px solid var(--print-border) !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
  }

  .enhanced-card h3,
  .enhanced-table td,
  .enhanced-table th {
    color: var(--print-foreground) !important;
  }
}

#painel-root .hidden {
  display: none !important;
}

#painel-root,
#painel-root main,
#filters-panel,
#main-content-area {
  width: 100%;
  max-width: 100%;
  min-width: 0;
}

#main-content-area canvas {
  max-width: 100% !important;
}

#insights-cascade-container.max-h-0 {
  margin-bottom: -1.25rem;
  border-width: 0;
}