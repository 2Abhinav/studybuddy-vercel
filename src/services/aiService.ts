// Client Document Extraction, Page-Aware PDF Reader & Authenticated OCR Helper

const extScriptCache: Record<string, Promise<void>> = {};

function readCsrfCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)astrivo_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

function loadExtScript(src: string): Promise<void> {
  if (src in extScriptCache) return extScriptCache[src];
  extScriptCache[src] = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Failed to load document parser library."));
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

export interface ExtractedDocumentPayload {
  fileName: string;
  mimeType: string;
  fileSize: number;
  pageCount: number;
  pages: Array<{ page: number; text: string }>;
  scannedNotice: string;
  fullText: string;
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

async function tryServerOcrOrPolish(payload: {
  prompt?: string;
  systemOverride?: string;
  imageBase64?: string;
  imageMime?: string;
}): Promise<string | null> {
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    const csrf = readCsrfCookie();
    if (csrf) headers["X-CSRF-Token"] = csrf;
    const endpoint = payload.imageBase64 ? "/api/nova/ocr" : "/api/ai";
    const r = await fetch(endpoint, {
      method: "POST",
      credentials: "include",
      headers,
      body: JSON.stringify(payload),
    });
    if (!r.ok) return null;
    const out = await r.json();
    return out?.text ? String(out.text) : null;
  } catch {
    return null;
  }
}

export async function polishWithAiIfAvailable(
  rawText: string,
  setStatus?: (msg: string) => void
): Promise<string> {
  const cleaned = cleanExtractedText(rawText);
  if (!cleaned || cleaned.length < 40) return cleaned;
  setStatus?.("Structuring extracted notes...");
  const polished = await tryServerOcrOrPolish({
    prompt: cleaned.slice(0, 14000),
    systemOverride:
      "Clean up raw extracted study notes into crisp, well-punctuated study sentences. Format definitions as 'Term: concise definition.' on separate lines. Preserve every fact.",
  });
  return polished ? cleanExtractedText(polished) : cleaned;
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
        setStatus(`OCR scanning (${Math.round((m.progress || 0) * 100)}%)...`);
      }
    },
  });
  return cleanExtractedText(res?.data?.text || "");
}

async function readImageSmart(
  fileOrDataUrl: File | string,
  setStatus?: (msg: string) => void
): Promise<string> {
  const rawUrl =
    typeof fileOrDataUrl === "string"
      ? fileOrDataUrl
      : await new Promise<string>((res, rej) => {
          const rd = new FileReader();
          rd.onload = () => res(String(rd.result || ""));
          rd.onerror = () => rej(new Error("Could not read image file."));
          rd.readAsDataURL(fileOrDataUrl);
        });
  const compressed = await compressDataUrl(rawUrl, 1600);
  const b64 = compressed.split(",")[1] || "";
  setStatus?.("Reading image text...");
  const serverText = b64 ? await tryServerOcrOrPolish({ imageBase64: b64, imageMime: "image/jpeg" }) : null;
  if (serverText) return cleanExtractedText(serverText);
  return ocrOffline(compressed, setStatus);
}

async function extractPdfStructured(
  file: File,
  setStatus?: (msg: string) => void
): Promise<ExtractedDocumentPayload> {
  setStatus?.("Loading PDF engine...");
  await loadExtScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
  const w = window as unknown as {
    pdfjsLib: {
      GlobalWorkerOptions: { workerSrc: string };
      getDocument: (src: { data: ArrayBuffer }) => {
        promise: Promise<{ numPages: number; getPage: (n: number) => Promise<any> }>;
      };
    };
  };
  w.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  const buf = await file.arrayBuffer();
  if (!buf.byteLength) throw new Error("This PDF file is empty (0 bytes).");

  let pdf;
  try {
    pdf = await w.pdfjsLib.getDocument({ data: buf }).promise;
  } catch {
    throw new Error("Could not parse PDF. The file may be corrupted or password-protected.");
  }

  const maxPages = Math.min(pdf.numPages, 120);
  const pages: Array<{ page: number; text: string }> = [];
  let scannedTotal = 0;
  let scannedUncovered = 0;

  for (let p = 1; p <= maxPages; p++) {
    setStatus?.(`Extracting PDF page ${p} of ${maxPages}...`);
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

    if (txt.replace(/\s+/g, "").length >= 25) {
      pages.push({ page: p, text: txt });
    } else {
      scannedTotal++;
      if (scannedTotal <= 8) {
        setStatus?.(`Running OCR on scanned page ${p}/${maxPages}...`);
        const vp = page.getViewport({ scale: 1.8 });
        const cvs = document.createElement("canvas");
        cvs.width = vp.width;
        cvs.height = vp.height;
        await page.render({ canvasContext: cvs.getContext("2d"), viewport: vp }).promise;
        const imgTxt = await readImageSmart(cvs.toDataURL("image/jpeg", 0.88), setStatus);
        if (imgTxt.trim()) pages.push({ page: p, text: imgTxt.trim() });
        else scannedUncovered++;
      } else {
        scannedUncovered++;
      }
    }
  }

  const notices: string[] = [];
  if (pdf.numPages > maxPages) {
    notices.push(`Processed first ${maxPages} of ${pdf.numPages} total pages.`);
  }
  if (scannedUncovered > 0) {
    notices.push(`${scannedUncovered} scanned page(s) lacked readable embedded text and exceeded the OCR cap.`);
  } else if (scannedTotal > 0) {
    notices.push(`Applied OCR on ${scannedTotal} scanned page(s).`);
  }

  const fullText = pages.map((pg) => (pages.length > 1 ? `[Page ${pg.page}]\n${pg.text}` : pg.text)).join("\n\n");
  if (!fullText.trim()) {
    throw new Error("No extractable text found in this PDF. It appears to be image-only/scanned beyond OCR limits.");
  }

  return {
    fileName: file.name,
    mimeType: file.type || "application/pdf",
    fileSize: file.size,
    pageCount: pdf.numPages,
    pages,
    scannedNotice: notices.join(" "),
    fullText,
  };
}

export async function extractStructuredDocument(
  file: File,
  setStatus?: (msg: string) => void
): Promise<ExtractedDocumentPayload> {
  if (!file) throw new Error("No file selected.");
  if (file.size === 0) throw new Error(`"${file.name}" is empty (0 bytes).`);
  if (file.size > 12 * 1024 * 1024) {
    throw new Error(`"${file.name}" exceeds the 12 MB upload limit.`);
  }

  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();

  if (type.startsWith("image/") || /\.(png|jpe?g|webp|bmp|gif|tiff?)$/.test(name)) {
    const text = cleanExtractedText(await readImageSmart(file, setStatus));
    if (!text) throw new Error(`No readable text detected in "${file.name}".`);
    return {
      fileName: file.name,
      mimeType: type || "image/jpeg",
      fileSize: file.size,
      pageCount: 1,
      pages: [{ page: 1, text }],
      scannedNotice: "Extracted via OCR",
      fullText: text,
    };
  }

  if (type === "application/pdf" || /\.pdf$/.test(name)) {
    return extractPdfStructured(file, setStatus);
  }

  if (/\.docx$/.test(name) || type.includes("wordprocessingml")) {
    setStatus?.("Reading Word document (.docx)...");
    await loadExtScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js");
    const w = window as unknown as {
      mammoth: { extractRawText: (arg: { arrayBuffer: ArrayBuffer }) => Promise<{ value?: string }> };
    };
    const res = await w.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    const text = cleanExtractedText(res.value || "");
    if (!text) throw new Error(`"${file.name}" contains no readable text.`);
    return {
      fileName: file.name,
      mimeType: type || "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      fileSize: file.size,
      pageCount: Math.max(1, Math.ceil(text.length / 2800)),
      pages: [{ page: 1, text }],
      scannedNotice: "",
      fullText: text,
    };
  }

  if (/\.doc$/.test(name) || type === "application/msword") {
    setStatus?.("Reading legacy .doc file...");
    const raw = new TextDecoder("utf-8", { fatal: false }).decode(await file.arrayBuffer());
    const runs = raw.match(/[A-Za-z0-9][A-Za-z0-9 ,.;:()'"\-/\n]{12,}/g) || [];
    const text = cleanExtractedText(runs.join("\n"));
    if (!text) throw new Error(`Could not extract readable text from "${file.name}".`);
    return {
      fileName: file.name,
      mimeType: "application/msword",
      fileSize: file.size,
      pageCount: 1,
      pages: [{ page: 1, text }],
      scannedNotice: "",
      fullText: text,
    };
  }

  if (/\.rtf$/.test(name)) {
    const rtf = await file.text();
    const text = cleanExtractedText(
      rtf.replace(/\\par[d]?/g, "\n").replace(/\{\*?\\[^}]+\}|\\[a-z]+\d*\s?|[{}]/g, "")
    );
    if (!text) throw new Error(`"${file.name}" has no readable text.`);
    return {
      fileName: file.name,
      mimeType: "application/rtf",
      fileSize: file.size,
      pageCount: 1,
      pages: [{ page: 1, text }],
      scannedNotice: "",
      fullText: text,
    };
  }

  if (/\.html?$/.test(name)) {
    const doc = new DOMParser().parseFromString(await file.text(), "text/html");
    const text = cleanExtractedText(doc.body?.innerText || doc.body?.textContent || "");
    if (!text) throw new Error(`"${file.name}" has no visible text.`);
    return {
      fileName: file.name,
      mimeType: "text/html",
      fileSize: file.size,
      pageCount: 1,
      pages: [{ page: 1, text }],
      scannedNotice: "",
      fullText: text,
    };
  }

  if (/\.(txt|md|markdown|csv)$/i.test(name) || type.startsWith("text/")) {
    setStatus?.("Reading text document...");
    const text = cleanExtractedText(await file.text());
    if (!text) throw new Error(`"${file.name}" contains no readable text.`);
    return {
      fileName: file.name,
      mimeType: type || "text/plain",
      fileSize: file.size,
      pageCount: Math.max(1, Math.ceil(text.length / 3000)),
      pages: [{ page: 1, text }],
      scannedNotice: "",
      fullText: text,
    };
  }

  throw new Error(
    `Unsupported file format "${file.name}". Upload PDF, DOCX, DOC, TXT, MD, CSV, RTF, HTML, or PNG/JPG images.`
  );
}

/** Convenience wrapper used cleanly by Notes.tsx */
export async function extractAnyFile(
  file: File,
  setStatus?: (msg: string) => void
): Promise<string> {
  const doc = await extractStructuredDocument(file, setStatus);
  return doc.fullText;
}

export interface ExtractedVtuSubject {
  code: string;
  name: string;
  credits: number;
  marks: number | null;
  grade?: string;
}

/**
 * Extracts VTU / Dr. AIT subjects, credits, marks & grades from an uploaded marks-card image or screenshot
 * via authenticated Vision OCR (`/api/nova/ocr`) with local Tesseract regex fallback.
 */
export async function extractVtuMarksCardFromImage(file: File): Promise<ExtractedVtuSubject[]> {
  if (!/\.(png|jpg|jpeg|webp)$/i.test(file.name) && !file.type.startsWith("image/")) {
    throw new Error("Upload a PNG, JPG, or WebP screenshot/photo of your marks card.");
  }

  const rawUrl = await new Promise<string>((res, rej) => {
    const rd = new FileReader();
    rd.onload = () => res(String(rd.result || ""));
    rd.onerror = () => rej(new Error("Could not read marks-card image."));
    rd.readAsDataURL(file);
  });
  const compressed = await compressDataUrl(rawUrl, 1600);
  const b64 = compressed.includes(",") ? compressed.split(",")[1] : compressed;

  const aiJsonText = await tryServerOcrOrPolish({
    imageBase64: b64,
    imageMime: "image/jpeg",
    systemOverride:
      "You are a precise VTU/Dr. AIT engineering marks-card parser. Output ONLY a valid JSON array with no markdown fences: [{\"code\":\"22CS31\",\"name\":\"Data Structures\",\"credits\":4,\"marks\":86,\"grade\":\"A+\"}]. Infer missing credits conservatively (default 3 or 4) and leave marks null if only letter grade is visible.",
    prompt:
      "Extract all university course rows from this semester marks card/result screenshot into a JSON array of {code, name, credits, marks, grade}.",
  });

  if (aiJsonText) {
    const stripped = aiJsonText.replace(/```json|```/gi, "").trim();
    const startIdx = stripped.indexOf("[");
    const endIdx = stripped.lastIndexOf("]");
    if (startIdx >= 0 && endIdx > startIdx) {
      try {
        const parsed = JSON.parse(stripped.slice(startIdx, endIdx + 1));
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed
            .filter((row: any) => row && (row.code || row.name))
            .map((row: any) => ({
              code: String(row.code || "COURSE").trim().toUpperCase().slice(0, 18),
              name: String(row.name || row.code || "Extracted Subject").trim().slice(0, 80),
              credits: Math.max(0.5, Math.min(12, Number(row.credits || 3) || 3)),
              marks:
                row.marks !== null && row.marks !== undefined && !Number.isNaN(Number(row.marks))
                  ? Math.max(0, Math.min(100, Math.round(Number(row.marks))))
                  : null,
              grade: row.grade ? String(row.grade).trim().toUpperCase() : undefined,
            }));
        }
      } catch {}
    }
  }

  // Fallback local OCR line matcher (for patterns like "22MAT11 Engineering Mathematics 84 P" or "22CS32 ... 78")
  const fallbackText = await ocrOffline(compressed);
  const rows: ExtractedVtuSubject[] = [];
  const lineRe = /\b(\d{2}[A-Z]{2,5}\d{2,3}[A-Z]?)\b\s+([A-Za-z0-9 &,\-/()]{3,50}?)\s+(\d{1,3})\b/g;
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(fallbackText)) !== null) {
    const code = m[1].trim().toUpperCase();
    const name = m[2].trim();
    const num = Number(m[3]);
    const marks = num >= 0 && num <= 100 ? num : null;
    rows.push({ code, name, credits: 4, marks });
  }
  if (!rows.length) {
    throw new Error("Could not detect structured VTU subject rows in that image. Try a clearer crop.");
  }
  return rows;
}
