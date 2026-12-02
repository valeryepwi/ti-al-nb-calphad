import React, { useMemo, useState } from "react";
import { Check, Copy, ExternalLink, Filter } from "lucide-react";
import { REVIEW_CHECK_ITEMS, STOICHIOMETRY_AUDIT, type ReviewCheckItem } from "../data/reviewItems";

type CategoryFilter = "all" | ReviewCheckItem["category"];

export const ReviewAuditView: React.FC<{ onJumpToManuscript: () => void; onJumpToGraphs: () => void }> = ({
  onJumpToManuscript,
  onJumpToGraphs,
}) => {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (category === "all") return REVIEW_CHECK_ITEMS;
    return REVIEW_CHECK_ITEMS.filter((item) => item.category === category);
  }, [category]);

  const counts = useMemo(() => {
    const confirmed = REVIEW_CHECK_ITEMS.filter((i) => i.status === "confirmed").length;
    const corrected = REVIEW_CHECK_ITEMS.filter((i) => i.status === "corrected").length;
    const authorAction = REVIEW_CHECK_ITEMS.filter((i) => i.status === "author_action").length;
    return { total: REVIEW_CHECK_ITEMS.length, confirmed, corrected, authorAction };
  }, []);

  const copyReplacement = async (item: ReviewCheckItem) => {
    await navigator.clipboard.writeText(item.replacementEn);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const statusTone = (status: ReviewCheckItem["status"]) => {
    if (status === "confirmed") return "text-emerald-700";
    if (status === "corrected") return "text-blue-700";
    return "text-amber-700";
  };

  const statusGlyph = (status: ReviewCheckItem["status"]) => {
    if (status === "confirmed") return "●";
    if (status === "corrected") return "◆";
    return "▲";
  };

  return (
    <div className="space-y-8">
      {/* Executive Summary Metrics Row (Clean typographic grid, zero pill clutter) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="text-xs text-slate-500">Жёлтые [CHECK] + аудит</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">{counts.total}</span>
            <span className="text-xs text-slate-500">пунктов разобрано</span>
          </div>
        </div>
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="text-xs text-slate-500">Подтверждено источниками</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold tabular-nums text-emerald-700">{counts.confirmed}</span>
            <span className="text-xs text-slate-500">[28, 56, 57, 60, 73, SGTE]</span>
          </div>
        </div>
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="text-xs text-slate-500">Исправлено расчётом и графикой</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold tabular-nums text-blue-700">{counts.corrected}</span>
            <span className="text-xs text-slate-500">Zr, Табл. 3, опечатка, Fig. 1–4</span>
          </div>
        </div>
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div className="text-xs text-slate-500">Действия перед подачей</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold tabular-nums text-amber-700">{counts.authorAction}</span>
            <span className="text-xs text-slate-500">сверка TDB + Zenodo DOI</span>
          </div>
        </div>
      </div>

      {/* Filter Bar & Quick Jump Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 mr-1" />
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: "all", label: "Все (14)" },
                { id: "methodology", label: "Методика и TDB (4)" },
                { id: "validation", label: "Валидация [28, 60] (2)" },
                { id: "references", label: "Библиография (5)" },
                { id: "figures_editorial", label: "Графики и правки (3)" },
              ] as Array<{ id: CategoryFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategory(f.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === f.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={onJumpToGraphs}
            className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Открыть сглаженные графики <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <span className="text-slate-300">·</span>
          <button
            type="button"
            onClick={onJumpToManuscript}
            className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Перейти к чистовику статьи <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Checklist Cards */}
      <div className="space-y-5">
        {filtered.map((item) => (
          <article key={item.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            {/* Metadata Header (Zero-pill unboxed typography) */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-500">
                <span className="font-mono font-semibold text-slate-900">{item.code}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-700 font-medium">{item.section}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">стр. {item.page}</span>
              </div>
              <div className={`font-medium ${statusTone(item.status)}`}>
                <span aria-hidden="true" className="mr-1.5">{statusGlyph(item.status)}</span>
                {item.statusLabel}
              </div>
            </div>

            {/* Original Yellow Remark Quote */}
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded text-sm text-amber-950 font-serif">
              <div className="text-xs font-sans font-medium text-amber-800 mb-1">
                Исходное выделенное замечание / фрагмент в рукописи:
              </div>
              <span className="check-highlight">{item.originalQuote}</span>
            </div>

            {/* Technical Answer & Verification (Russian) */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                Анализ и ответ (подтверждение):
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{item.analysisRu}</p>
              {item.verificationDetail && (
                <p className="text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                  {item.verificationDetail}
                </p>
              )}
            </div>

            {/* Ready-to-Insert English Replacement */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold text-slate-900">
                  Исправленная формулировка для статьи (English):
                </span>
                <button
                  type="button"
                  onClick={() => copyReplacement(item)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" /> Скопировано
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Копировать текст
                    </>
                  )}
                </button>
              </div>
              <p className="text-sm font-serif text-slate-900 bg-slate-50 border border-slate-200 rounded p-3.5 leading-relaxed">
                {item.replacementEn}
              </p>
            </div>
          </article>
        ))}
      </div>

      {/* Quantitative Stoichiometry Audit Table for CHECK-03 */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Проверочный расчёт стехиометрии к CHECK-03: Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%)
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Сравнение точного молярного пересчёта по атомным массам IUPAC и состава, заданного в исходном скрипте <code className="font-mono">compute.py</code>.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-white text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">Элемент</th>
                <th className="py-3 px-4 font-medium text-right">Номинал, wt.%</th>
                <th className="py-3 px-4 font-medium text-right">Атомная масса</th>
                <th className="py-3 px-4 font-medium text-right">Моль / 100 г</th>
                <th className="py-3 px-4 font-medium text-right">Точный at.%</th>
                <th className="py-3 px-4 font-medium text-right">В compute.py</th>
                <th className="py-3 px-4 font-medium text-right">Δ, at.%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-xs">
              {STOICHIOMETRY_AUDIT.map((row) => (
                <tr key={row.element} className={row.element === "Zr" ? "bg-amber-50/70" : "bg-white"}>
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-900">{row.element}</td>
                  <td className="py-2.5 px-4 text-right text-slate-700">{row.wtPct}</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{row.atomicMass}</td>
                  <td className="py-2.5 px-4 text-right text-slate-600">{row.molesPer100g}</td>
                  <td className="py-2.5 px-4 text-right font-semibold text-slate-900">{row.exactAtPct}</td>
                  <td className="py-2.5 px-4 text-right text-slate-700">{row.usedInScript}</td>
                  <td
                    className={`py-2.5 px-4 text-right font-semibold ${
                      row.element === "Zr" ? "text-amber-800" : "text-slate-600"
                    }`}
                  >
                    {row.deltaAtPct}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
