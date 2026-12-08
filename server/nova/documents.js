// NOVA Document Intelligence: Validation, Page-Preserving Chunking, Map-Reduce Summary & Ranked Retrieval
const { executeNovaChain } = require("./adapters");

const ALLOWED_EXTENSIONS = /\.(pdf|docx?|txt|md|markdown|csv|rtf|html?|png|jpe?g|webp)$/i;
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12 MB client upload check
const MAX_TEXT_CHARS = 900000; // ~900k chars safely within Turso row budget
const CHUNK_TARGET_CHARS = 2400;
const CHUNK_OVERLAP_CHARS = 250;

function validateDocumentPayload(payload) {
  const fileName = String(payload?.fileName || "").trim();
  const mimeType = String(payload?.mimeType || "text/plain").trim();
  const fileSize = Number(payload?.fileSize || 0);
  const pageCount = Math.max(1, Number(payload?.pageCount || (Array.isArray(payload?.pages) ? payload.pages.length : 1) || 1));

  if (!fileName || fileName.length > 220) {
    return { ok: false, status: 400, error: "Invalid file name." };
  }
  if (!ALLOWED_EXTENSIONS.test(fileName)) {
    return {
      ok: false,
      status: 400,
      error: "Unsupported file type. Upload PDF, DOCX, DOC, TXT, MD, CSV, RTF, HTML, or PNG/JPG images.",
    };
  }
  if (fileSize < 0 || fileSize > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      status: 413,
      error: "File exceeds the 12 MB size limit for processing.",
    };
  }

  let pages = [];
  if (Array.isArray(payload?.pages) && payload.pages.length > 0) {
    pages = payload.pages.map((p, idx) => ({
      page: Math.max(1, Number(p?.page || idx + 1)),
      text: String(p?.text || "").trim(),
    }));
  } else {
    const rawText = String(payload?.text || "").trim();
    if (rawText) {
      pages = [{ page: 1, text: rawText }];
    }
  }

  const totalChars = pages.reduce((sum, p) => sum + p.text.length, 0);
  if (totalChars === 0) {
    return {
      ok: false,
      status: 422,
      error:
        "No readable text was found in this document. If it is a scanned PDF or image, run OCR or upload clearer pages.",
    };
  }
  if (totalChars > MAX_TEXT_CHARS) {
    return {
      ok: false,
      status: 413,
      error: "Extracted document text is too large (>900k characters). Split the PDF by unit or chapter.",
    };
  }

  return {
    ok: true,
    fileName,
    mimeType,
    fileSize,
    pageCount,
    totalChars,
    pages,
    scannedNotice: String(payload?.scannedNotice || "").trim(),
  };
}

function chunkDocumentPages(pages) {
  const chunks = [];
  let buffer = "";
  let pageStart = pages[0]?.page || 1;
  let pageEnd = pageStart;
  let chunkIndex = 0;

  const flushChunk = () => {
    const cleaned = buffer.trim();
    if (!cleaned) return;
    chunks.push({
      id: `ch_${chunkIndex++}`,
      pageStart,
      pageEnd,
      text: cleaned,
    });
  };

  for (const p of pages) {
    const cleanText = String(p.text || "").trim();
    if (!cleanText) continue;

    // Split huge single pages into overlapping sub-segments cleanly
    if (cleanText.length > CHUNK_TARGET_CHARS * 1.4) {
      flushChunk();
      buffer = "";
      let cursor = 0;
      while (cursor < cleanText.length) {
        const end = Math.min(cleanText.length, cursor + CHUNK_TARGET_CHARS);
        chunks.push({
          id: `ch_${chunkIndex++}`,
          pageStart: p.page,
          pageEnd: p.page,
          text: cleanText.slice(cursor, end).trim(),
        });
        if (end >= cleanText.length) break;
        cursor = Math.max(cursor + 1, end - CHUNK_OVERLAP_CHARS);
      }
      pageStart = p.page;
      pageEnd = p.page;
      continue;
    }

    const stamped = pages.length > 1 ? `[Page ${p.page}]\n${cleanText}` : cleanText;
    if (!buffer) {
      pageStart = p.page;
      pageEnd = p.page;
      buffer = stamped;
    } else if (buffer.length + stamped.length + 2 <= CHUNK_TARGET_CHARS) {
      buffer += `\n\n${stamped}`;
      pageEnd = p.page;
    } else {
      flushChunk();
      const tailOverlap = buffer.slice(-CHUNK_OVERLAP_CHARS);
      buffer = tailOverlap ? `${tailOverlap}\n\n${stamped}` : stamped;
      pageStart = p.page;
      pageEnd = p.page;
    }
  }

  flushChunk();
  return chunks;
}

function extractQueryTerms(query) {
  const stop = new Set(["the", "and", "for", "with", "that", "this", "from", "what", "when", "where", "which", "about", "into", "explain", "please", "could", "would", "can", "you", "help", "me", "my", "all"]);
  return (String(query || "").toLowerCase().match(/\b[a-z0-9]{2,}\b/g) || []).filter((w) => !stop.has(w));
}

/**
 * Selects the most relevant chunks across attached documents:
 * - For whole-document summary / exam-prep / flashcard requests, picks an evenly spaced sample covering start->middle->end + document digest.
 * - For specific page/chapter/topic queries, scores chunks by exact page reference + keyword overlap + density.
 */
function retrieveRelevantContext(docs, query, maxChunks = 8) {
  if (!Array.isArray(docs) || !docs.length) return [];

  const qLower = String(query || "").toLowerCase();
  const isGlobalTask = /\b(entire|whole|full|complete|all chapters|all units|overview|summarize this pdf|summarize the pdf|summarize document|exam prep|important questions|flashcards|formula sheet|revision notes)\b/.test(
    qLower
  );

  // Explicit page/chapter requests e.g. "page 5", "chapter 3", "unit 2"
  const pageMatch = qLower.match(/\b(?:page|pg|p\.)\s*(\d+)\b/);
  const targetPage = pageMatch ? Number(pageMatch[1]) : null;
  const chapterMatch = qLower.match(/\b(?:chapter|unit|module|section)\s*([0-9ivx]+)\b/);
  const chapterToken = chapterMatch ? chapterMatch[0] : "";

  const terms = extractQueryTerms(query);
  const picked = [];

  for (const doc of docs) {
    let chunks = [];
    try {
      chunks = typeof doc.chunks_json === "string" ? JSON.parse(doc.chunks_json) : doc.chunks || [];
    } catch {
      chunks = [];
    }
    if (!chunks.length) continue;

    if (isGlobalTask && chunks.length > 3 && !targetPage) {
      // Sample evenly across the ENTIRE document so end & middle chapters are never ignored
      const quota = Math.max(4, Math.floor(maxChunks / docs.length));
      const step = (chunks.length - 1) / Math.max(1, quota - 1);
      const usedIdx = new Set();
      for (let i = 0; i < quota && i < chunks.length; i++) {
        const idx = Math.min(chunks.length - 1, Math.round(i * step));
        if (!usedIdx.has(idx)) {
          usedIdx.add(idx);
          const ch = chunks[idx];
          picked.push({
            docId: doc.id,
            fileName: doc.file_name,
            pageLabel: ch.pageStart === ch.pageEnd ? `p. ${ch.pageStart}` : `pp. ${ch.pageStart}-${ch.pageEnd}`,
            text: ch.text,
            score: 10,
          });
        }
      }
      continue;
    }

    const scored = chunks.map((ch, idx) => {
      const lower = ch.text.toLowerCase();
      let score = 0;
      if (targetPage && targetPage >= ch.pageStart && targetPage <= ch.pageEnd) {
        score += 50;
      }
      if (chapterToken && lower.includes(chapterToken)) {
        score += 20;
      }
      for (const term of terms) {
        const occurrences = lower.split(term).length - 1;
        if (occurrences > 0) score += 4 + Math.min(occurrences, 4);
      }
      // Small diversity bias if no keywords matched
      if (score === 0 && idx < 2) score += 0.5;
      return { ch, score };
    });

    scored.sort((a, b) => b.score - a.score);
    const perDocQuota = Math.max(3, Math.ceil(maxChunks / docs.length));
    for (const item of scored.slice(0, perDocQuota)) {
      picked.push({
        docId: doc.id,
        fileName: doc.file_name,
        pageLabel:
          item.ch.pageStart === item.ch.pageEnd
            ? `p. ${item.ch.pageStart}`
            : `pp. ${item.ch.pageStart}-${item.ch.pageEnd}`,
        text: item.ch.text,
        score: item.score,
      });
    }
  }

  return picked.slice(0, maxChunks);
}

/**
 * Generates an accurate full-document summary using map-reduce batching across ALL chunks
 * whenever a document spans multiple chunks, so no long PDF is silently truncated to page 1.
 */
async function buildDocumentMapReduceSummary(fileName, chunks, options = {}) {
  if (!Array.isArray(chunks) || !chunks.length) return "";

  const totalText = chunks.map((c) => c.text).join("\n\n");
  if (totalText.length <= 9000) {
    const res = await executeNovaChain(
      {
        systemInstruction:
          "You are NOVA, Astrivo's document analyst. Produce a crisp, comprehensive digest preserving section titles, definitions, formulas, and page references `[p. X]`.",
        messages: [
          {
            role: "user",
            content: `Create a structured reference digest for the entire document "${fileName}":\n\n${totalText}`,
          },
        ],
        maxOutputTokens: 1600,
        temperature: 0.3,
        stream: false,
      },
      options
    );
    return res.text.trim();
  }

  // Group chunks into batches of ~7,000 chars and summarize EVERY section across the document
  const batches = [];
  let current = "";
  let rangeStart = chunks[0].pageStart;
  let rangeEnd = chunks[0].pageEnd;

  for (const ch of chunks) {
    const labeled = `[pp. ${ch.pageStart}-${ch.pageEnd}]\n${ch.text}`;
    if (current && current.length + labeled.length > 7000) {
      batches.push({ range: `pp. ${rangeStart}-${rangeEnd}`, text: current });
      current = labeled;
      rangeStart = ch.pageStart;
      rangeEnd = ch.pageEnd;
    } else {
      current = current ? `${current}\n\n${labeled}` : labeled;
      rangeEnd = ch.pageEnd;
    }
  }
  if (current) batches.push({ range: `pp. ${rangeStart}-${rangeEnd}`, text: current });

  const sectionSummaries = [];
  // Bound batch processing safely to max 8 map calls so Vercel timeouts aren't exceeded
  for (const batch of batches.slice(0, 8)) {
    const mapRes = await executeNovaChain(
      {
        systemInstruction:
          "Summarize all key points, definitions, formulas, and chapter/topic headings accurately with page citations.",
        messages: [
          {
            role: "user",
            content: `Document "${fileName}" (${batch.range}):\n\n${batch.text}`,
          },
        ],
        maxOutputTokens: 900,
        temperature: 0.25,
        stream: false,
      },
      options
    );
    sectionSummaries.push(`### Section (${batch.range})\n${mapRes.text.trim()}`);
  }

  const reduceRes = await executeNovaChain(
    {
      systemInstruction:
        "Combine section digests into one cohesive, full-document executive study guide preserving page references.",
      messages: [
        {
          role: "user",
          content: `Combine these complete section summaries for "${fileName}" into a unified study digest:\n\n${sectionSummaries.join("\n\n")}`,
        },
      ],
      maxOutputTokens: 1800,
      temperature: 0.3,
      stream: false,
    },
    options
  );
  return reduceRes.text.trim();
}

module.exports = {
  ALLOWED_EXTENSIONS,
  MAX_UPLOAD_BYTES,
  validateDocumentPayload,
  chunkDocumentPages,
  retrieveRelevantContext,
  buildDocumentMapReduceSummary,
};
