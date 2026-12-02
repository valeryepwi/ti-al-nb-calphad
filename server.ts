import "dotenv/config";
import express from "express";
import fs from "fs";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { createGeminiClient, normalizeInteraction } from "./server/gemini.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MIME_MAP: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain",
  ".py": "text/plain",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB limit
  },
});

function resolveMimeType(originalName: string, providedMime?: string): string {
  const ext = path.extname(originalName || "").toLowerCase();
  if (ALLOWED_MIME_MAP[ext]) {
    return ALLOWED_MIME_MAP[ext];
  }
  if (providedMime && Object.values(ALLOWED_MIME_MAP).includes(providedMime)) {
    return providedMime;
  }
  return "";
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "20mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // ---------------------------------------------------------------------------
  // 1. Deep Research Agent (deep-research-preview-04-2026 via Interactions API)
  // ---------------------------------------------------------------------------
  app.post("/api/research/start", async (req, res) => {
    try {
      const { prompt, collaborativePlanning, previousInteractionId } = req.body as {
        prompt?: string;
        collaborativePlanning?: boolean;
        previousInteractionId?: string;
      };

      if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
        res.status(400).json({ error: "Укажите тему или вопрос для исследования." });
        return;
      }

      const ai = createGeminiClient();
      const createParams: Record<string, unknown> = {
        agent: "deep-research-preview-04-2026",
        input: prompt.trim(),
        background: true,
        agent_config: {
          type: "deep-research",
          thinking_summaries: "auto",
          collaborative_planning: Boolean(collaborativePlanning),
        },
      };

      if (previousInteractionId && typeof previousInteractionId === "string") {
        createParams.previous_interaction_id = previousInteractionId;
      }

      const interaction = await ai.interactions.create(
        createParams as Parameters<typeof ai.interactions.create>[0]
      );

      res.json(normalizeInteraction(interaction));
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to start Deep Research interaction.";
      console.error("[Deep Research start error]:", err);
      res.status(500).json({ error: message });
    }
  });

  app.get("/api/research/:id", async (req, res) => {
    try {
      const interactionId = req.params.id;
      if (!interactionId || interactionId.length > 200) {
        res.status(400).json({ error: "Invalid interaction ID." });
        return;
      }

      const ai = createGeminiClient();
      const interaction = await ai.interactions.get(interactionId);
      res.json(normalizeInteraction(interaction));
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to poll Deep Research interaction.";
      console.error("[Deep Research poll error]:", err);
      res.status(500).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // 2. Document & File Analysis (gemini-4-hydrogen via @google/genai SDK)
  // Supports .pdf, .docx, .xlsx, .pptx (plus preloaded workspace manuscript PDF)
  // ---------------------------------------------------------------------------
  app.post("/api/analyze-file", upload.single("file"), async (req, res) => {
    try {
      const prompt =
        typeof req.body?.prompt === "string" && req.body.prompt.trim()
          ? req.body.prompt.trim()
          : "Проанализируй документ, выдели ключевые научные положения, структурированные данные и дай рекомендации.";
      const mode = typeof req.body?.mode === "string" ? req.body.mode : "summary";
      const useWorkspacePaper = req.body?.useWorkspacePaper === "true";

      let fileBuffer: Buffer;
      let mimeType: string;
      let fileName: string;

      if (req.file) {
        fileName = req.file.originalname;
        mimeType = resolveMimeType(req.file.originalname, req.file.mimetype);
        if (!mimeType) {
          res.status(400).json({
            error:
              "Поддерживаются только файлы PDF (.pdf), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), TXT и Python (.py).",
          });
          return;
        }
        fileBuffer = req.file.buffer;
      } else if (useWorkspacePaper) {
        const defaultPdfPath = path.resolve(
          __dirname,
          "public/assets/aistudio/Ti_Al_Nb_O_Phase_CALPHAD_new_paper_d714cd95.pdf"
        );
        if (!fs.existsSync(defaultPdfPath)) {
          res.status(404).json({ error: "Загруженная рукопись PDF не найдена в проекте." });
          return;
        }
        fileBuffer = fs.readFileSync(defaultPdfPath);
        mimeType = "application/pdf";
        fileName = "Ti_Al_Nb_O_Phase_CALPHAD_new_paper.pdf";
      } else {
        res.status(400).json({
          error: "Выберите файл (.pdf, .docx, .xlsx, .pptx) или используйте текущую рукопись.",
        });
        return;
      }

      const ai = createGeminiClient();

      const systemInstruction =
        mode === "structured"
          ? "Ты научный редактор и специалист по термодинамике сплавов и материаловедению. Извлеки структурированные данные (таблицы составов, температуры фазовых переходов, доли фаз, энтальпии, замечания [CHECK] и библиографические ссылки) в чётком Markdown с таблицами. Отвечай на русском языке, сохраняя оригинальные английские формулы и термины."
          : "Ты научный рецензент и эксперт по CALPHAD и интерметаллидам Ti–Al–Nb. Дай точный, фактологически обоснованный ответ строго по содержимому загруженного документа, цитируя разделы, таблицы и значения. Отвечай на русском языке, сохраняя научную точность.";

      const base64Data = fileBuffer.toString("base64");
      const filePart = {
        inlineData: {
          mimeType,
          data: base64Data,
        },
      };
      const textPart = {
        text: prompt,
      };

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts: [filePart, textPart] },
        config: {
          systemInstruction,
        },
      });

      res.json({
        fileName,
        mimeType,
        sizeBytes: fileBuffer.length,
        answer: response.text ?? "",
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Ошибка при анализе документа через Gemini API.";
      console.error("[Document analysis error]:", err);
      res.status(500).json({ error: message });
    }
  });

  // ---------------------------------------------------------------------------
  // Vite dev middleware or production static assets
  // ---------------------------------------------------------------------------
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
