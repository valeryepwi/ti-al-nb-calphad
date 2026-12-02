import React, { useState } from "react";
import { Check, Copy, Download, FileText, Printer } from "lucide-react";
import {
  generateRevisedMarkdown,
  MANUSCRIPT_META,
  REVISED_SECTIONS,
  UPDATED_TABLE_3,
  VERIFIED_REFERENCES,
} from "../data/revisedManuscript";

export const ManuscriptView: React.FC = () => {
  const [highlightMode, setHighlightMode] = useState<"yellow" | "clean">("yellow");
  const [copied, setCopied] = useState(false);

  const handleCopyMarkdown = async () => {
    const md = generateRevisedMarkdown(highlightMode === "yellow");
    await navigator.clipboard.writeText(md);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadMarkdown = () => {
    const md = generateRevisedMarkdown(highlightMode === "yellow");
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =
      highlightMode === "yellow"
        ? "Ti_Al_Nb_CALPHAD_Revised_Highlighted.md"
        : "Ti_Al_Nb_CALPHAD_Revised_Clean.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadWordHtml = () => {
    const includeYellow = highlightMode === "yellow";
    const sectionsHtml = REVISED_SECTIONS.map(
      (sec) => `
      <h2>${sec.heading}</h2>
      ${sec.paragraphs
        .map(
          (para) =>
            `<p>${para
              .map((seg) => {
                if (seg.highlighted && includeYellow) {
                  return `<span style="background:#fef08a;padding:1px 3px;">${seg.text}</span> <em style="color:#854d0e;font-size:10pt;">[${seg.note}]</em>`;
                }
                return seg.text;
              })
              .join("")}</p>`
        )
        .join("")}
    `
    ).join("");

    const table3Html = `
      <h3>Table 3. Phase assemblages calculated at 900 °C compared against experimental section [28].</h3>
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;font-size:10pt;">
        <tr style="background:#1e293b;color:#ffffff;">
          <th>Alloy (at.%)</th><th>Calculated at 900 °C</th><th>Experimental 900 °C Field [28]</th><th>Agreement</th>
        </tr>
        ${UPDATED_TABLE_3.map(
          (r) => `<tr><td>${r.alloy}</td><td>${r.calculated}</td><td>${r.experimentalDistl}</td><td>${r.agreement}</td></tr>`
        ).join("")}
      </table>
    `;

    const refsHtml = `
      <h2>Verified &amp; Updated References</h2>
      ${VERIFIED_REFERENCES.map((r) => {
        const body = r.updated && includeYellow ? `<span style="background:#fef08a;">${r.text}</span> <em>(${r.note})</em>` : r.text;
        return `<p style="font-size:10pt;margin-bottom:4pt;"><strong>${r.num}</strong> ${body}</p>`;
      }).join("")}
    `;

    const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"><title>${MANUSCRIPT_META.title}</title>
<style>
  body { font-family: Georgia, "Times New Roman", serif; line-height: 1.55; max-width: 740px; margin: 24px auto; color: #111827; }
  h1 { font-size: 16pt; margin-bottom: 8pt; }
  h2 { font-size: 13pt; margin-top: 16pt; border-bottom: 1px solid #cbd5e1; padding-bottom: 3pt; }
  p { text-align: justify; margin-bottom: 8pt; font-size: 11pt; }
</style></head>
<body>
  <h1>${MANUSCRIPT_META.title}</h1>
  <p><strong>${MANUSCRIPT_META.authors}</strong><br/>${MANUSCRIPT_META.affiliation}<br/>${MANUSCRIPT_META.orcid}</p>
  <p><strong>Keywords:</strong> ${MANUSCRIPT_META.keywords}</p>
  ${sectionsHtml}
  ${table3Html}
  ${refsHtml}
</body></html>`;

    const blob = new Blob([docHtml], { type: "application/msword;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = includeYellow
      ? "Ti_Al_Nb_CALPHAD_Revised_Highlighted.doc"
      : "Ti_Al_Nb_CALPHAD_Revised_Clean.doc";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Исправленный вариант рукописи
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Все 11 замечаний <code className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded text-amber-950">[CHECK]</code> закрыты и интегрированы. Переключайте режим подсветки перед экспортом.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setHighlightMode("yellow")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                highlightMode === "yellow"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              С жёлтой подсветкой ответов
            </button>
            <button
              type="button"
              onClick={() => setHighlightMode("clean")}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                highlightMode === "clean"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Чистовик для журнала
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Скопировано" : "Копировать"}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            .md
          </button>

          <button
            type="button"
            onClick={handleDownloadWordHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            Скачать Word (.doc)
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Печать / PDF
          </button>
        </div>
      </div>

      {/* Paper Canvas */}
      <article className="print-container max-w-4xl mx-auto bg-white border border-slate-200 rounded-lg p-8 md:p-12 manuscript-prose text-slate-900">
        <header className="pb-6 mb-8 border-b border-slate-200 text-center space-y-3">
          <h1 className="text-2xl font-bold leading-snug text-slate-950 font-serif">
            {MANUSCRIPT_META.title}
          </h1>
          <div className="text-sm font-semibold text-slate-800 font-sans">
            {MANUSCRIPT_META.authors}
          </div>
          <div className="text-xs text-slate-600 font-sans leading-relaxed">
            {MANUSCRIPT_META.affiliation}
            <br />
            {MANUSCRIPT_META.orcid}
          </div>
          <div className="text-xs text-slate-600 font-sans pt-2 text-left">
            <strong className="text-slate-900">Keywords:</strong> {MANUSCRIPT_META.keywords}
          </div>
        </header>

        <div className="space-y-8">
          {REVISED_SECTIONS.map((sec) => (
            <section key={sec.id} className="space-y-3">
              <h2 className="text-lg font-bold text-slate-950 font-sans border-b border-slate-100 pb-1.5">
                {sec.heading}
              </h2>
              {sec.paragraphs.map((para, pIdx) => (
                <p key={pIdx} className="text-[15.5px] text-slate-800 text-justify">
                  {para.map((seg, sIdx) => {
                    if (seg.highlighted && highlightMode === "yellow") {
                      return (
                        <span key={sIdx}>
                          <mark className="check-highlight">{seg.text}</mark>
                          {seg.note && (
                            <span className="ml-1.5 text-xs font-sans font-medium text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                              {seg.note}
                            </span>
                          )}
                        </span>
                      );
                    }
                    return <React.Fragment key={sIdx}>{seg.text}</React.Fragment>;
                  })}
                </p>
              ))}
            </section>
          ))}

          {/* Updated Table 3 */}
          <section className="space-y-3 pt-2">
            <h2 className="text-lg font-bold text-slate-950 font-sans border-b border-slate-100 pb-1.5">
              Table 3 (Обновлённая). Phase assemblages calculated at 900 °C vs. experimental section [28]
            </h2>
            <div className="overflow-x-auto border border-slate-200 rounded">
              <table className="w-full text-left border-collapse font-sans text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2.5 px-3 font-medium">Alloy (at.%)</th>
                    <th className="py-2.5 px-3 font-medium">Calculated at 900 °C (mole fractions)</th>
                    <th className="py-2.5 px-3 font-medium">Experimental 900 °C Field [28]</th>
                    <th className="py-2.5 px-3 font-medium">Assessment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {UPDATED_TABLE_3.map((row) => (
                    <tr key={row.alloy} className={highlightMode === "yellow" ? "bg-amber-50/40" : "bg-white"}>
                      <td className="py-2.5 px-3 font-mono font-medium text-slate-900">{row.alloy}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">{row.calculated}</td>
                      <td className="py-2.5 px-3 text-slate-900 font-medium">{row.experimentalDistl}</td>
                      <td className="py-2.5 px-3 text-slate-600">{row.agreement}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Verified References */}
          <section className="space-y-3 pt-2">
            <h2 className="text-lg font-bold text-slate-950 font-sans border-b border-slate-100 pb-1.5">
              Verified &amp; Completed References (Обновлённые позиции списка литературы)
            </h2>
            <div className="space-y-2.5 text-sm font-sans">
              {VERIFIED_REFERENCES.map((ref) => (
                <div key={ref.num} className="leading-relaxed text-slate-800">
                  <span className="font-mono font-semibold text-slate-900 mr-2">{ref.num}</span>
                  {ref.updated && highlightMode === "yellow" ? (
                    <>
                      <mark className="check-highlight">{ref.text}</mark>
                      {ref.note && (
                        <span className="ml-1.5 text-xs text-amber-800 font-medium">
                          — {ref.note}
                        </span>
                      )}
                    </>
                  ) : (
                    <span>{ref.text}</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </article>
    </div>
  );
};
