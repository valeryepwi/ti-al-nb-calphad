import { GoogleGenAI } from "@google/genai";

export function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Please verify your key in Settings > Secrets."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export interface NormalizedResearchStep {
  id: string;
  type: string;
  title: string;
  detail: string;
  queries?: string[];
  urls?: string[];
}

export interface NormalizedInteractionState {
  id: string;
  status: string;
  fullText: string;
  steps: NormalizedResearchStep[];
  citations: Array<{ title: string; url: string }>;
  error?: string;
}

function extractTextFromContentArray(content: unknown): string {
  if (!Array.isArray(content)) return "";
  const parts: string[] = [];
  for (const item of content) {
    if (
      item &&
      typeof item === "object" &&
      "type" in item &&
      (item as { type?: unknown }).type === "text" &&
      "text" in item &&
      typeof (item as { text?: unknown }).text === "string"
    ) {
      parts.push((item as { text: string }).text);
    }
  }
  return parts.join("");
}

export function normalizeInteraction(raw: unknown): NormalizedInteractionState {
  const interaction = (raw ?? {}) as Record<string, unknown>;
  const id = typeof interaction.id === "string" ? interaction.id : "";
  const status = typeof interaction.status === "string" ? interaction.status : "unknown";
  const rawSteps = Array.isArray(interaction.steps) ? interaction.steps : [];

  let fullText = "";
  const steps: NormalizedResearchStep[] = [];
  const citationsMap = new Map<string, { title: string; url: string }>();

  rawSteps.forEach((stepObj, idx) => {
    const step = (stepObj ?? {}) as Record<string, unknown>;
    const type = typeof step.type === "string" ? step.type : "unknown";

    if (type === "model_output") {
      const text = extractTextFromContentArray(step.content);
      if (text) {
        fullText += (fullText ? "\n\n" : "") + text;
        steps.push({
          id: `step-${idx}`,
          type,
          title: "Синтез исследовательского отчёта",
          detail: text.slice(0, 220) + (text.length > 220 ? "…" : ""),
        });
      }
    } else if (type === "thought") {
      const summaryText = extractTextFromContentArray(step.summary);
      if (summaryText) {
        steps.push({
          id: `step-${idx}`,
          type,
          title: "Аналитический шаг",
          detail: summaryText,
        });
      }
    } else if (type === "google_search_call") {
      const args = (step.arguments ?? {}) as Record<string, unknown>;
      const queries = Array.isArray(args.queries)
        ? args.queries.filter((q): q is string => typeof q === "string")
        : typeof args.query === "string"
          ? [args.query]
          : [];
      steps.push({
        id: `step-${idx}`,
        type,
        title: "Поиск в научных источниках",
        detail: queries.join(" · ") || "Выполнение поискового запроса",
        queries,
      });
    } else if (type === "google_search_result") {
      const result = step.result;
      const urls: string[] = [];
      if (Array.isArray(result)) {
        for (const r of result) {
          if (r && typeof r === "object") {
            const rec = r as Record<string, unknown>;
            const url = typeof rec.url === "string" ? rec.url : "";
            const title = typeof rec.title === "string" ? rec.title : url;
            if (url) {
              urls.push(url);
              if (!citationsMap.has(url)) {
                citationsMap.set(url, { title, url });
              }
            }
          }
        }
      }
      steps.push({
        id: `step-${idx}`,
        type,
        title: `Получено источников: ${urls.length}`,
        detail: urls.slice(0, 3).join("\n"),
        urls,
      });
    } else if (type === "url_context_call") {
      const args = (step.arguments ?? {}) as Record<string, unknown>;
      const urls = Array.isArray(args.urls)
        ? args.urls.filter((u): u is string => typeof u === "string")
        : [];
      steps.push({
        id: `step-${idx}`,
        type,
        title: "Чтение первоисточников",
        detail: urls.join("\n") || "Анализ веб-страниц и публикаций",
        urls,
      });
    } else if (type === "code_execution_call") {
      steps.push({
        id: `step-${idx}`,
        type,
        title: "Вычислительная проверка",
        detail: "Запуск расчётного скрипта в среде агента",
      });
    } else if (type === "code_execution_result") {
      const resText =
        typeof step.result === "string"
          ? step.result
          : extractTextFromContentArray(step.result);
      steps.push({
        id: `step-${idx}`,
        type,
        title: "Результат вычисления",
        detail: resText.slice(0, 260),
      });
    }
  });

  // Fallback to output_text only if steps contained no model_output text
  if (!fullText && typeof interaction.output_text === "string") {
    fullText = interaction.output_text;
  }

  let errorMsg: string | undefined;
  if (interaction.error) {
    errorMsg =
      typeof interaction.error === "string"
        ? interaction.error
        : JSON.stringify(interaction.error);
  }

  return {
    id,
    status,
    fullText,
    steps,
    citations: Array.from(citationsMap.values()),
    error: errorMsg,
  };
}
