import type { AiProvider, ChatMessage } from "../types/study";

const extScriptCache: Record<string, Promise<void>> = {};

function loadExtScript(src: string): Promise<void> {
  if (src in extScriptCache) return extScriptCache[src];
  extScriptCache[src] = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load library: " + src));
    document.head.appendChild(s);
  });
  return extScriptCache[src];
}

export function cleanExtractedText(raw: string): string {
  return String(raw || "")
    .replace(/\r/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((l) => l.replace(/[ \t]{2,}/g, " ").trim())
    .join("\n")
    .trim();
}

export async function callAiApi(payload: {
  provider: AiProvider;
  apiKey: string;
  prompt?: string;
  notes?: string;
  history?: ChatMessage[];
  systemOverride?: string;
  imageBase64?: string;
  imageMime?: string;
}): Promise<{ text?: string; error?: string; ok: boolean }> {
  if (payload.provider === "offline" || !payload.apiKey) {
    return { ok: false, error: "No online AI provider configured" };
  }
  const r = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const out = await r.json();
  return { ok: r.ok && Boolean(out.text), text: out.text, error: out.error };
}

async function tryAnyAiCall(
  activeProvider: AiProvider,
  apiKeys: Record<string, string>,
  payload: Record<string, unknown>
): Promise<string | null> {
  const pref = activeProvider !== "offline" && apiKeys[activeProvider] ? activeProvider : null;
  const prov =
    pref ||
    (apiKeys.gemini ? "gemini" : apiKeys.groq ? "groq" : apiKeys.claude ? "claude" : null);
  if (!prov || !apiKeys[prov]) return null;
  try {
    const res = await callAiApi({
      provider: prov as AiProvider,
      apiKey: apiKeys[prov],
      ...payload,
    });
    return res.ok && res.text ? res.text : null;
  } catch {
    return null;
  }
}

export async function polishWithAiIfAvailable(
  rawText: string,
  activeProvider: AiProvider,
  apiKeys: Record<string, string>,
  setStatus?: (msg: string) => void
): Promise<string> {
  const cleaned = cleanExtractedText(rawText);
  if (!cleaned || cleaned.length < 40) return cleaned;
  const sys =
    "Clean up raw extracted study notes into crisp, well-punctuated study sentences. Format definitions as 'Term: concise definition.' on separate lines. Fix spacing errors and preserve every fact.";
  const polished = await tryAnyAiCall(activeProvider, apiKeys, {
    prompt: cleaned.slice(0, 14000),
    notes: "",
    systemOverride: sys,
  });
  if (polished) {
    setStatus?.("AI structured notes ready");
    return cleanExtractedText(polished);
  }
  return cleaned;
}

export function compressDataUrl(dataUrl: string, maxDim = 1800): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
      const cvs = document.createElement("canvas");
      cvs.width = Math.round(img.width * sc);
      cvs.height = Math.round(img.height * sc);
      cvs.getContext("2d")?.drawImage(img, 0, 0, cvs.width, cvs.height);
      resolve(cvs.toDataURL("image/jpeg", 0.86));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function ocrOffline(source: string, setStatus?: (msg: string) => void): Promise<string> {
  setStatus?.("Loading local OCR engine...");
  await loadExtScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
  const w = window as unknown as {
    Tesseract: { recognize: (s: string, lang: string, opts: unknown) => Promise<{ data?: { text?: string } }> };
  };
  const res = await w.Tesseract.recognize(source, "eng", {
    logger: (m: { status?: string; progress?: number }) => {
      if (m.status === "recognizing text" && setStatus) {
        setStatus(`Scanning image text (${Math.round((m.progress || 0) * 100)}%)...`);
      }
    },
  });
  return cleanExtractedText(res?.data?.text || "");
}

async function readImageSmart(
  fileOrDataUrl: File | string,
  activeProvider: AiProvider,
  apiKeys: Record<string, string>,
  setStatus?: (msg: string) => void
): Promise<string> {
  const rawUrl =
    typeof fileOrDataUrl === "string"
      ? fileOrDataUrl
      : await new Promise<string>((res) => {
          const rd = new FileReader();
          rd.onload = () => res(String(rd.result || ""));
          rd.readAsDataURL(fileOrDataUrl);
        });
  const compressed = await compressDataUrl(rawUrl, 1600);
  const b64 = compressed.split(",")[1];
  setStatus?.("Reading image with Vision AI...");
  const aiText = await tryAnyAiCall(activeProvider, apiKeys, {
    imageBase64: b64,
    imageMime: "image/jpeg",
  });
  if (aiText) return cleanExtractedText(aiText);
  return ocrOffline(compressed, setStatus);
}

async function extractPdfSmart(
  file: File,
  activeProvider: AiProvider,
  apiKeys: Record<string, string>,
  setStatus?: (msg: string) => void
): Promise<string> {
  setStatus?.("Loading PDF reader...");
  await loadExtScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
  const w = window as unknown as {
    pdfjsLib: {
      GlobalWorkerOptions: { workerSrc: string };
      getDocument: (src: { data: ArrayBuffer }) => { promise: Promise<{ numPages: number; getPage: (n: number) => Promise<any> }> };
    };
  };
  w.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  const buf = await file.arrayBuffer();
  const pdf = await w.pdfjsLib.getDocument({ data: buf }).promise;
  const total = Math.min(pdf.numPages, 35);
  const pageTexts: string[] = [];
  let scannedPages = 0;

  for (let p = 1; p <= total; p++) {
    setStatus?.(`Reading PDF page ${p}/${total}...`);
    const page = await pdf.getPage(p);
    const tc = await page.getTextContent();
    const lines: Record<number, Array<{ x: number; str: string }>> = {};
    for (const item of tc.items || []) {
      const y = Math.round((item.transform?.[5] || 0) / 4) * 4;
      if (!lines[y]) lines[y] = [];
      lines[y].push({ x: item.transform?.[4] || 0, str: item.str || "" });
    }
    const txt = Object.keys(lines)
      .sort((a, b) => Number(b) - Number(a))
      .map((y) =>
        lines[Number(y)]
          .sort((a, b) => a.x - b.x)
          .map((i) => i.str)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim()
      )
      .filter(Boolean)
      .join("\n");

    if (txt.replace(/\s+/g, "").length >= 25) pageTexts.push(txt);
    else {
      scannedPages++;
      if (scannedPages <= 8) {
        setStatus?.(`OCR scanning page ${p}/${total}...`);
        const vp = page.getViewport({ scale: 2.0 });
        const cvs = document.createElement("canvas");
        cvs.width = vp.width;
        cvs.height = vp.height;
        await page.render({ canvasContext: cvs.getContext("2d"), viewport: vp }).promise;
        const imgTxt = await readImageSmart(cvs.toDataURL("image/jpeg", 0.9), activeProvider, apiKeys, setStatus);
        if (imgTxt.trim()) pageTexts.push(imgTxt.trim());
      }
    }
  }

  let combined = pageTexts.join("\n\n");
  if (!combined.trim() && file.size <= 3.5 * 1024 * 1024) {
    setStatus?.("Extracting scanned PDF with AI...");
    const b64 = await new Promise<string>((res) => {
      const rd = new FileReader();
      rd.onload = () => res(String(rd.result || "").split(",")[1] || "");
      rd.readAsDataURL(file);
    });
    const aiPdf = await tryAnyAiCall(activeProvider, apiKeys, {
      imageBase64: b64,
      imageMime: "application/pdf",
    });
    if (aiPdf) combined = aiPdf;
  }
  return polishWithAiIfAvailable(combined, activeProvider, apiKeys, setStatus);
}

export async function extractAnyFile(
  file: File,
  activeProvider: AiProvider,
  apiKeys: Record<string, string>,
  setStatus?: (msg: string) => void
): Promise<string> {
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (type.startsWith("image/") || /\.(png|jpe?g|webp|bmp|gif|tiff?)$/.test(name)) {
    return cleanExtractedText(await readImageSmart(file, activeProvider, apiKeys, setStatus));
  }
  if (type === "application/pdf" || /\.pdf$/.test(name)) {
    return extractPdfSmart(file, activeProvider, apiKeys, setStatus);
  }
  if (/\.docx$/.test(name) || type.includes("wordprocessingml")) {
    setStatus?.("Reading Word document...");
    await loadExtScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js");
    const w = window as unknown as {
      mammoth: { extractRawText: (arg: { arrayBuffer: ArrayBuffer }) => Promise<{ value?: string }> };
    };
    const res = await w.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return polishWithAiIfAvailable(res.value || "", activeProvider, apiKeys, setStatus);
  }
  if (/\.doc$/.test(name) || type === "application/msword") {
    setStatus?.("Reading legacy .doc file...");
    const raw = new TextDecoder("utf-8", { fatal: false }).decode(await file.arrayBuffer());
    const runs = raw.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:()'"\-/\n]{12,}/g) || [];
    return polishWithAiIfAvailable(runs.join("\n"), activeProvider, apiKeys, setStatus);
  }
  if (/\.rtf$/.test(name)) {
    const rtf = await file.text();
    const plain = rtf.replace(/\\par[d]?/g, "\n").replace(/\{\*?\\[^}]+\}|\\[a-z]+\d*\s?|[{}]/g, "");
    return polishWithAiIfAvailable(plain, activeProvider, apiKeys, setStatus);
  }
  if (/\.html?$/.test(name)) {
    const doc = new DOMParser().parseFromString(await file.text(), "text/html");
    return cleanExtractedText(doc.body?.innerText || doc.body?.textContent || "");
  }
  setStatus?.("Reading text document...");
  return cleanExtractedText(await file.text());
}
