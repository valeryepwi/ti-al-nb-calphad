import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowRight, CheckCircle2, Download, ExternalLink, Loader2, Play, Search, Square } from "lucide-react";

interface ResearchStep {
  id: string;
  type: string;
  title: string;
  detail: string;
  queries?: string[];
  urls?: string[];
}

interface ResearchState {
  id: string;
  status: string;
  fullText: string;
  steps: ResearchStep[];
  citations: Array<{ title: string; url: string }>;
  error?: string;
}

const PRESET_PROMPTS = [
  {
    title: "Сверка Таблицы 3 с Distl et al. (2022) при 900 °C",
    prompt:
      "Compare the experimental 900 °C isothermal section of the Ti-rich Ti–Al–Nb system from Distl et al. (J. Phase Equilib. Diffus., 2022, Part I, doi:10.1007/s11669-022-00963-8) against Witusiewicz et al. (2009) for seven compositions (at.%): Ti-22Al-25Nb, Ti-25Al-25Nb, Ti-27Al-21Nb, Ti-23Al-23Nb, Ti-25Al-12Nb, Ti-25Al-10Nb, Ti-15Al-40Nb. Report exact experimental phase fields, presence of ωo phase, and tie-line discrepancies.",
  },
  {
    title: "Расхождение ΔHf фазы O2-Ti2AlNb (−36 vs −27 кДж/моль-атом)",
    prompt:
      "Investigate why the CALPHAD formation enthalpy of ordered O2-Ti2AlNb in Witusiewicz et al. (2009) is approximately −36.0 kJ/mol-atom at 298 K while DFT-PBE studies (Wu et al. 2008; Chirumamilla & Sai Gautam 2025) report −26.3 to −27.2 kJ/mol-atom. Compare reference states (SER vs DFT ground states), calorimetric data, and implications for re-optimization.",
  },
  {
    title: "Растворимость Mo и Zr в O-фазе Ti2AlNb (DFT и MLIP)",
    prompt:
      "Review first-principles DFT, experimental site-occupancy, and MLIP-assisted CALPHAD literature on Mo and Zr partitioning across the 8g (Ti), 4c2 (Nb), and 4c1 (Al) sublattices of orthorhombic O-phase Ti2AlNb and B2 matrix, including effects on O-phase solvus temperature and ordering energetics.",
  },
];

export const DeepResearchView: React.FC = () => {
  const [prompt, setPrompt] = useState(PRESET_PROMPTS[0].prompt);
  const [collaborative, setCollaborative] = useState(false);
  const [planFeedback, setPlanFeedback] = useState("");
  const [research, setResearch] = useState<ResearchState | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [awaitingPlanApproval, setAwaitingPlanApproval] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    setIsPolling(false);
  };

  useEffect(() => {
    return () => stopPolling();
  }, []);

  const startPolling = (interactionId: string, isPlanningPhase: boolean) => {
    stopPolling();
    setIsPolling(true);

    const pollOnce = async () => {
      try {
        const res = await fetch(`/api/research/${encodeURIComponent(interactionId)}`);
        const data = (await res.json()) as ResearchState & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        setResearch(data);

        if (data.status === "completed") {
          stopPolling();
          setAwaitingPlanApproval(isPlanningPhase);
        } else if (data.status === "failed" || data.status === "cancelled") {
          stopPolling();
          setErrorMsg(data.error || `Исследование завершилось со статусом: ${data.status}`);
        }
      } catch (err) {
        stopPolling();
        setErrorMsg(err instanceof Error ? err.message : "Ошибка при опросе статуса исследования.");
      }
    };

    pollOnce();
    pollTimerRef.current = window.setInterval(pollOnce, 4500);
  };

  const launchResearch = async (opts?: {
    customInput?: string;
    planMode?: boolean;
    previousId?: string;
  }) => {
    const queryText = (opts?.customInput ?? prompt).trim();
    if (!queryText) return;

    setErrorMsg(null);
    setIsSubmitting(true);
    setAwaitingPlanApproval(false);
    const usePlanMode = opts?.planMode ?? collaborative;

    try {
      const res = await fetch("/api/research/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: queryText,
          collaborativePlanning: usePlanMode,
          previousInteractionId: opts?.previousId,
        }),
      });
      const data = (await res.json()) as ResearchState & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setResearch(data);
      if (data.id) {
        startPolling(data.id, usePlanMode);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Не удалось запустить Deep Research.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadReport = () => {
    if (!research?.fullText) return;
    const blob = new Blob([research.fullText], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "deep_research_calphad_report.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-xl font-semibold text-slate-900">
          Автономный научный поиск и верификация источников (Deep Research)
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Запускает многошаговый поиск по рецензируемой литературе CALPHAD / DFT / Ti–Al–Nb и формирует отчёт с прямыми ссылками.
        </p>
      </div>

      {/* Presets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PRESET_PROMPTS.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => setPrompt(item.prompt)}
            className="text-left p-4 bg-slate-50 hover:bg-white border border-slate-200 hover:border-blue-300 rounded-lg transition-colors cursor-pointer"
          >
            <div className="text-xs font-semibold text-slate-900">{item.title}</div>
            <p className="text-xs text-slate-600 mt-1.5 line-clamp-3 leading-relaxed">{item.prompt}</p>
          </button>
        ))}
      </div>

      {/* Query Composer */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <label htmlFor="research-prompt" className="block text-xs font-semibold text-slate-800">
          Исследовательский запрос
        </label>
        <textarea
          id="research-prompt"
          rows={4}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Введите научный вопрос для глубокого поиска по публикациям..."
          className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={collaborative}
              onChange={(e) => setCollaborative(e.target.checked)}
              className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            Согласовать план исследования перед выполнением
          </label>

          <div className="flex items-center gap-2">
            {isPolling && (
              <button
                type="button"
                onClick={stopPolling}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                Остановить опрос
              </button>
            )}
            <button
              type="button"
              disabled={isSubmitting || isPolling || !prompt.trim()}
              onClick={() => launchResearch()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSubmitting || isPolling ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Search className="w-3.5 h-3.5" />
              )}
              {isSubmitting ? "Запуск..." : isPolling ? "Идёт исследование..." : "Запустить исследование"}
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Live Progress & Report Workspace */}
      {research && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Live Steps & Sources */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">Ход выполнения</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-slate-700">
                  {isPolling && <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />}
                  {research.status === "completed" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                  {research.status}
                </span>
              </div>

              {research.steps.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Ожидание первых шагов поиска и анализа источников...
                </p>
              ) : (
                <ol className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {research.steps.map((st) => (
                    <li key={st.id} className="p-2.5 bg-white border border-slate-200 rounded text-xs space-y-1">
                      <div className="font-semibold text-slate-900">{st.title}</div>
                      {st.detail && (
                        <p className="text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                          {st.detail}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {research.citations.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
                <div className="text-xs font-semibold text-slate-900">
                  Найденные источники ({research.citations.length})
                </div>
                <ul className="space-y-2 max-h-[260px] overflow-y-auto">
                  {research.citations.map((c) => (
                    <li key={c.url} className="text-xs">
                      <a
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-1.5 text-blue-700 hover:underline break-all"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0 mt-0.5" />
                        <span>{c.title || c.url}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>

          {/* Right Column: Collaborative Plan Approval or Full Cited Report */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
              <div className="text-sm font-semibold text-slate-900">
                {awaitingPlanApproval ? "План исследования (требуется подтверждение)" : "Итоговый отчёт с цитированием"}
              </div>
              {research.fullText && (
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Скачать .md
                </button>
              )}
            </div>

            {research.fullText ? (
              <div className="prose prose-sm prose-slate max-w-none leading-relaxed">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{research.fullText}</ReactMarkdown>
              </div>
            ) : (
              <div className="py-12 text-center text-sm text-slate-500">
                {isPolling
                  ? "Агент собирает данные из научных баз и формирует отчёт. Это обычно занимает 1–3 минуты."
                  : "Результат появится здесь после завершения анализа."}
              </div>
            )}

            {/* Collaborative plan refinement / approval bar */}
            {awaitingPlanApproval && research.id && (
              <div className="pt-4 border-t border-slate-200 space-y-3 bg-slate-50 -mx-6 -mb-6 p-5 rounded-b-lg">
                <div className="text-xs font-semibold text-slate-900">
                  Уточните план или запустите выполнение исследования
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={planFeedback}
                    onChange={(e) => setPlanFeedback(e.target.value)}
                    placeholder="Например: добавь сравнение с базой Cupid et al. (2009)..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <button
                    type="button"
                    disabled={!planFeedback.trim() || isSubmitting}
                    onClick={() => {
                      const fb = planFeedback.trim();
                      setPlanFeedback("");
                      launchResearch({
                        customInput: fb,
                        planMode: true,
                        previousId: research.id,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    Уточнить план
                  </button>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      launchResearch({
                        customInput: "Approve plan and execute full research report with citations.",
                        planMode: false,
                        previousId: research.id,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Утвердить и запустить
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
