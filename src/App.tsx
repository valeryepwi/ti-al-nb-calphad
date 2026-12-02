import { useState } from "react";
import { Download } from "lucide-react";
import { DeepResearchView } from "./components/DeepResearchView";
import { DocumentAnalyzerView } from "./components/DocumentAnalyzerView";
import { ManuscriptView } from "./components/ManuscriptView";
import { ReviewAuditView } from "./components/ReviewAuditView";
import { SmoothDiagramsView } from "./components/SmoothDiagramsView";
import { PLOT_SMOOTH_PY } from "./data/pythonScripts";
import { generateRevisedMarkdown } from "./data/revisedManuscript";

type WorkspaceTab = "audit" | "diagrams" | "manuscript" | "research" | "analyzer";

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: "audit", label: "Замечания (11)" },
  { id: "diagrams", label: "Графики линиями" },
  { id: "manuscript", label: "Исправленная статья" },
  { id: "research", label: "Deep Research" },
  { id: "analyzer", label: "Анализ файлов" },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("audit");

  const handleExportPackage = () => {
    const md = generateRevisedMarkdown(true);
    const triggerDownload = (content: string, filename: string, mime: string) => {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    };
    triggerDownload(md, "Ti_Al_Nb_CALPHAD_Revised_Highlighted.md", "text/markdown;charset=utf-8");
    window.setTimeout(() => {
      triggerDownload(PLOT_SMOOTH_PY, "plot_smooth.py", "text/x-python;charset=utf-8");
    }, 250);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("audit")}
            className="text-base font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ti–Al–Nb CALPHAD Studio
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav aria-label="Разделы рабочей среды" className="hidden md:flex items-center gap-6">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? "text-blue-700 border-blue-700"
                      : "text-slate-600 border-transparent hover:text-slate-950 hover:border-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleExportPackage}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Скачать пакет
            </button>
          </div>
        </div>

        {/* Compact mobile navigation row */}
        <div className="md:hidden overflow-x-auto border-t border-slate-100 px-4 py-2 flex items-center gap-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-600 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Manuscript Context Banner (Clean unboxed editorial metadata) */}
      <section className="no-print bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-6 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1 max-w-4xl">
            <div className="text-xs text-slate-500">
              V. A. Kostin, S. V. Akhonin, A. Yu. Severyn · ИЭС им. Е.О. Патона НАН Украины · Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%)
            </div>
            <h1 className="text-lg md:text-xl font-semibold text-slate-950 leading-snug">
              Аудит рукописи, ответы на жёлтые замечания [CHECK], сглаженные фазовые диаграммы и чистовик статьи
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600 shrink-0">
            <span>Al 12.46 at.%</span>
            <span aria-hidden="true">·</span>
            <span>Nb 21.71 at.%</span>
            <span aria-hidden="true">·</span>
            <span>Mo 1.05 at.%</span>
            <span aria-hidden="true">·</span>
            <span>Zr 1.11 at.%</span>
            <span aria-hidden="true">·</span>
            <span>T_solvus ≈ 790 °C</span>
          </div>
        </div>
      </section>

      {/* Main Workspace Container */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8">
        {activeTab === "audit" && (
          <ReviewAuditView
            onJumpToGraphs={() => setActiveTab("diagrams")}
            onJumpToManuscript={() => setActiveTab("manuscript")}
          />
        )}
        {activeTab === "diagrams" && <SmoothDiagramsView />}
        {activeTab === "manuscript" && <ManuscriptView />}
        {activeTab === "research" && <DeepResearchView />}
        {activeTab === "analyzer" && <DocumentAnalyzerView />}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Исходные файлы: Ti_Al_Nb_O_Phase_CALPHAD_new_paper.pdf · compute.py · plot.py
          </span>
          <span>
            Экспорт включает исправленную рукопись (.md / .doc) и скрипт гладких диаграмм plot_smooth.py
          </span>
        </div>
      </footer>
    </div>
  );
}
