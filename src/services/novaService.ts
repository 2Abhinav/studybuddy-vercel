// Frontend NOVA AI Client Service (Authenticated, CSRF-Protected, Real SSE Streaming)
import type { ExtractedDocumentPayload } from "./aiService";

export type NovaMode = "general" | "exam" | "feynman" | "code" | "planner" | "jarvis";

export interface NovaActionProposal {
  id: string;
  type:
    | "save_flashcards"
    | "save_notes"
    | "create_tasks"
    | "start_timer"
    | "launch_quiz"
    | "navigate_page"
    | "control_timer"
    | "complete_task"
    | "toggle_ambience"
    | "switch_theme";
  label: string;
  payload: Record<string, any>;
}

export interface NovaAttachmentMeta {
  id: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
  scannedNotice?: string;
}

export interface NovaMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  attachments?: NovaAttachmentMeta[];
  actions?: NovaActionProposal[];
  createdAt?: string;
}

export interface NovaConversation {
  id: string;
  title: string;
  mode: NovaMode;
  documentIds: string[];
  preview?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NovaDocumentInfo {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  pageCount: number;
  charCount: number;
  scannedNotice?: string;
  hasSummary?: boolean;
  createdAt?: string;
}

export interface NovaStatusInfo {
  configured: boolean;
  streamingSupported: boolean;
  maxUploadBytes: number;
  dailyRemaining: number;
}

function readCsrfCookie(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)astrivo_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

async function novaFetchJson<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = readCsrfCookie();
    if (csrf) headers["X-CSRF-Token"] = csrf;
  }

  const res = await fetch(url, { ...options, headers, credentials: "include" });
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { error: text };
  }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      code?: string;
      status?: number;
      unavailable?: boolean;
    };
    err.code = data?.code;
    err.status = res.status;
    err.unavailable = Boolean(data?.unavailable);
    throw err;
  }
  return data as T;
}

export async function getNovaStatus(): Promise<NovaStatusInfo> {
  return novaFetchJson("/api/nova/status");
}

export async function listNovaConversations(q = ""): Promise<NovaConversation[]> {
  const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
  const res = await novaFetchJson<{ conversations: NovaConversation[] }>(`/api/nova/conversations${qs}`);
  return res.conversations || [];
}

export async function createNovaConversation(payload: {
  title?: string;
  mode?: NovaMode;
  documentIds?: string[];
}): Promise<NovaConversation> {
  const res = await novaFetchJson<{ conversation: NovaConversation }>("/api/nova/conversations", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.conversation;
}

export async function updateNovaConversation(
  id: string,
  payload: { title?: string; mode?: NovaMode; documentIds?: string[] }
): Promise<void> {
  await novaFetchJson(`/api/nova/conversations/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteNovaConversation(id: string): Promise<void> {
  await novaFetchJson(`/api/nova/conversations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getNovaMessages(conversationId: string): Promise<{
  conversation: NovaConversation;
  messages: NovaMessage[];
}> {
  return novaFetchJson(`/api/nova/conversations/${encodeURIComponent(conversationId)}/messages`);
}

export async function listNovaDocuments(): Promise<NovaDocumentInfo[]> {
  const res = await novaFetchJson<{ documents: NovaDocumentInfo[] }>("/api/nova/documents");
  return res.documents || [];
}

export async function uploadNovaDocument(doc: ExtractedDocumentPayload): Promise<NovaDocumentInfo> {
  const res = await novaFetchJson<{ document: NovaDocumentInfo }>("/api/nova/documents", {
    method: "POST",
    body: JSON.stringify({
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      fileSize: doc.fileSize,
      pageCount: doc.pageCount,
      pages: doc.pages,
      scannedNotice: doc.scannedNotice,
    }),
  });
  return res.document;
}

export async function deleteNovaDocument(id: string): Promise<void> {
  await novaFetchJson(`/api/nova/documents/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function executeNovaActionRequest(action: NovaActionProposal): Promise<any> {
  return novaFetchJson("/api/nova/actions/execute", {
    method: "POST",
    body: JSON.stringify({ action }),
  });
}

export async function synthesizeNovaTts(
  text: string,
  voicePreset: "jarvis" | "mentor" | "empathy" | "coach" = "jarvis"
): Promise<{ ok: boolean; audioBase64?: string; mimeType?: string; engine?: string; fallback?: string }> {
  return novaFetchJson("/api/nova/tts", {
    method: "POST",
    body: JSON.stringify({ text, voicePreset }),
  });
}

export async function streamNovaChat(
  payload: {
    conversationId?: string;
    message: string;
    audioBase64?: string;
    audioMime?: string;
    fastVoice?: boolean;
    mode: NovaMode;
    documentIds: string[];
    attachments?: NovaAttachmentMeta[];
    activeNoteTitle?: string;
    activeNoteText?: string;
    includeWorkspaceContext?: boolean;
    regenerate?: boolean;
  },
  callbacks: {
    signal?: AbortSignal;
    onConversation?: (conv: NovaConversation, userMessageId: string) => void;
    onDelta?: (deltaText: string) => void;
    onDone?: (data: {
      messageId: string;
      content: string;
      actions: NovaActionProposal[];
      dailyRemaining?: number;
    }) => void;
    onError?: (err: { message: string; code?: string; unavailable?: boolean }) => void;
  }
): Promise<void> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const csrf = readCsrfCookie();
  if (csrf) headers["X-CSRF-Token"] = csrf;

  const res = await fetch("/api/nova/chat", {
    method: "POST",
    credentials: "include",
    headers,
    signal: callbacks.signal,
    body: JSON.stringify({ ...payload, stream: true }),
  });

  const ctype = (res.headers.get("content-type") || "").toLowerCase();
  if (!res.ok || !ctype.includes("text/event-stream") || !res.body) {
    let data: any = {};
    try {
      data = await res.json();
    } catch {
      data = { error: `NOVA request failed (${res.status})` };
    }
    callbacks.onError?.({
      message: data?.error || `NOVA request failed (${res.status})`,
      code: data?.code,
      unavailable: Boolean(data?.unavailable),
    });
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let currentEvent = "message";

  const dispatchEvent = (evtName: string, rawData: string) => {
    let parsed: any = {};
    try {
      parsed = JSON.parse(rawData);
    } catch {
      return;
    }
    if (evtName === "conversation") {
      callbacks.onConversation?.(parsed.conversation, parsed.userMessageId);
    } else if (evtName === "delta" && typeof parsed.text === "string") {
      callbacks.onDelta?.(parsed.text);
    } else if (evtName === "done") {
      callbacks.onDone?.(parsed);
    } else if (evtName === "error") {
      callbacks.onError?.({
        message: parsed.error || "NOVA encountered an error.",
        code: parsed.code,
        unavailable: Boolean(parsed.unavailable),
      });
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || "";

      for (const block of blocks) {
        const lines = block.split(/\r?\n/);
        currentEvent = "message";
        const dataLines: string[] = [];
        for (const l of lines) {
          if (l.startsWith("event:")) currentEvent = l.slice(6).trim();
          else if (l.startsWith("data:")) dataLines.push(l.slice(5).trim());
        }
        if (dataLines.length) {
          dispatchEvent(currentEvent, dataLines.join("\n"));
        }
      }
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {}
  }
}
