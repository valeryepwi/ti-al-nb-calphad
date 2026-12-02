import React, { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, FileSpreadsheet, FileText, Loader2, Send, Upload } from "lucide-react";

interface AnalysisResult {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  answer: string;
}

const QUICK_TASKS = [
  {
    label: "Сводка и проверка замечаний",
    mode: "summary",
    prompt:
      "Сделай структурированный научный разбор документа: главная цель, методика, основные количественные результаты, открытые замечания [CHECK] и рекомендации по доработке.",
  },
  {
    label: "Извлечь все таблицы и цифры",
    mode: "structured",
    prompt:
      "Извлеки все числовые таблицы, составы сплавов (в wt.% и at.%), температуры сольвусов, энтальпии образования и фазовые доли в виде структурированных Markdown-таблиц.",
  },
  {
    label: "Аудит библиографии и ограничений",
    mode: "summary",
    prompt:
      "Проверь все ограничения модели, указанные в документе, и выдели ссылки или утверждения, которые требуют экспериментального или расчётного подтверждения.",
  },
];

export const DocumentAnalyzerView: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [useWorkspacePaper, setUseWorkspacePaper] = useState(true);
  const [mode, setMode] = useState<"summary" | "structured">("summary");
  const [prompt, setPrompt] = useState(QUICK_TASKS[0].prompt);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    if (f) {
      setSelectedFile(f);
      setUseWorkspacePaper(false);
      setErrorMsg(null);
    }
  };

  const handleAnalyze = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      if (selectedFile) {
        formData.append("file", selectedFile);
      } else if (useWorkspacePaper) {
        formData.append("useWorkspacePaper", "true");
      } else {
        throw new Error("Выберите файл (.pdf, .docx, .xlsx, .pptx) или текущую рукопись.");
      }
      formData.append("prompt", prompt);
      formData.append("mode", mode);

      const res = await fetch("/api/analyze-file", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as AnalysisResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Ошибка анализа документа.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.answer) return;
    await navigator.clipboard.writeText(result.answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="text-xl font-semibold text-slate-900">
          Анализ научных документов и таблиц (PDF, Word, Excel, PowerPoint)
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Загрузите дополнительный файл (<code className="font-mono text-xs">.pdf</code>, <code className="font-mono text-xs">.docx</code>, <code className="font-mono text-xs">.xlsx</code>, <code className="font-mono text-xs">.pptx</code>) или задайте вопрос по уже прикреплённой рукописи статьи.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: File Source & Prompt Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="text-xs font-semibold text-slate-900">Источник документа</div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setUseWorkspacePaper(true);
                  setErrorMsg(null);
                }}
                className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  useWorkspacePaper && !selectedFile
                    ? "bg-white border-blue-600 text-slate-900"
                    : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                <FileText className="w-4 h-4 text-blue-700 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">
                    Ti_Al_Nb_O_Phase_CALPHAD_new_paper.pdf
                  </div>
                  <div className="text-[11px] text-slate-500">Загруженная рукопись (19 стр.)</div>
                </div>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,.txt,.py"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-full flex items-center gap-3 p-3 rounded-lg border border-dashed text-left transition-colors cursor-pointer ${
                  selectedFile
                    ? "bg-white border-blue-600 text-slate-900"
                    : "bg-white border-slate-300 text-slate-600 hover:border-slate-400"
                }`}
              >
                {selectedFile ? (
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <Upload className="w-4 h-4 text-slate-500 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">
                    {selectedFile ? selectedFile.name : "Загрузить свой файл (.pdf, .docx, .xlsx, .pptx)"}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {selectedFile
                      ? `${(selectedFile.size / 1024).toFixed(1)} КБ · готов к отправке`
                      : "До 25 МБ — таблицы ДСК, рецензии, презентации, статьи"}
                  </div>
                </div>
              </button>
            </div>

            {/* Quick Task Buttons */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-800">Быстрые сценарии</div>
              <div className="flex flex-col gap-1.5">
                {QUICK_TASKS.map((task) => (
                  <button
                    key={task.label}
                    type="button"
                    onClick={() => {
                      setPrompt(task.prompt);
                      setMode(task.mode as "summary" | "structured");
                    }}
                    className="text-left px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-blue-300 hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    {task.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode + Question */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <label htmlFor="doc-prompt" className="text-xs font-semibold text-slate-800">
                  Вопрос или инструкция
                </label>
                <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/70 rounded">
                  <button
                    type="button"
                    onClick={() => setMode("summary")}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                      mode === "summary" ? "bg-white text-slate-900" : "text-slate-600"
                    }`}
                  >
                    Разбор
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("structured")}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                      mode === "structured" ? "bg-white text-slate-900" : "text-slate-600"
                    }`}
                  >
                    Таблицы
                  </button>
                </div>
              </div>

              <textarea
                id="doc-prompt"
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-blue-600"
              />
            </div>

            <button
              type="button"
              disabled={loading || !prompt.trim()}
              onClick={handleAnalyze}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              {loading ? "Анализируем документ..." : "Проанализировать документ"}
            </button>
          </div>

          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Right: Structured Output */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 min-h-[420px]">
          <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-slate-200">
            <div>
              <div className="text-sm font-semibold text-slate-900">Результат анализа</div>
              {result && (
                <div className="text-xs text-slate-500 font-mono mt-0.5">
                  {result.fileName} · {(result.sizeBytes / 1024).toFixed(1)} КБ
                </div>
              )}
            </div>
            {result?.answer && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Скопировано" : "Копировать"}
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-blue-700" />
              <span className="text-xs">Чтение файла и извлечение данных...</span>
            </div>
          ) : result?.answer ? (
            <div className="prose prose-sm prose-slate max-w-none leading-relaxed">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.answer}</ReactMarkdown>
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-slate-500 max-w-md mx-auto">
              Выберите загруженную рукопись или прикрепите собственный файл (.pdf, .docx, .xlsx, .pptx) и нажмите «Проанализировать документ».
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
