// Neural Voice Synthesis Engine (Optional ElevenLabs Studio + Built-in Gemini Native Neural Voices)
const { buildProviderChain } = require("./config");

const TTS_VOICE_MAP = {
  jarvis: "Charon",   // Warm, poised, intelligent co-pilot
  mentor: "Orus",     // Grounded, calm academic mentor
  empathy: "Aoede",   // Gentle, soothing empathetic tone
  coach: "Puck",      // Crisp, energetic focus coach
};

/**
 * Wraps raw 16-bit mono signed PCM audio (24kHz default from Gemini TTS) in a standard RIFF/WAVE header
 * so all desktop & mobile browsers decode and play it natively.
 */
function wrapPcmAsWav(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * channels * bitsPerSample) / 8;
  const blockAlign = (channels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function cleanSpeechText(raw) {
  return String(raw || "")
    .replace(/```[\s\S]*?```/g, " Code example is displayed on screen. ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[#>*_~|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 950);
}

async function callElevenLabsTts(text, voicePreset, fetchImpl, signal) {
  const apiKey = String(process.env.ELEVENLABS_API_KEY || "").trim();
  if (!apiKey) return null;

  const voiceId =
    String(process.env.ELEVENLABS_VOICE_ID || "").trim() ||
    (voicePreset === "empathy" ? "EXAVITQu4vr4xnSDxMaL" : "pNInz6obpgDQGcFmaJgB");

  const res = await fetchImpl(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: String(process.env.ELEVENLABS_MODEL_ID || "eleven_flash_v2_5"),
        voice_settings: {
          stability: voicePreset === "empathy" ? 0.62 : 0.5,
          similarity_boost: 0.78,
          style: 0.25,
          use_speaker_boost: true,
        },
      }),
      signal,
    }
  );
  if (!res.ok) return null;
  const arrBuf = await res.arrayBuffer();
  return {
    audioBase64: Buffer.from(arrBuf).toString("base64"),
    mimeType: "audio/mpeg",
    engine: "studio-11",
  };
}

async function discoverGeminiTtsModels(apiKey, fetchImpl, signal) {
  try {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`,
      { method: "GET", signal }
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (Array.isArray(data?.models) ? data.models : [])
      .filter((m) => m?.name && /tts/i.test(m.name) && Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
      .map((m) => String(m.name).replace(/^models\//, ""));
  } catch {
    return [];
  }
}

async function callGeminiTts(text, voicePreset, fetchImpl, signal) {
  const chain = buildProviderChain();
  const gemEntry = chain.find((p) => p.id === "gemini");
  if (!gemEntry?.apiKey) return { result: null, diag: "no_key" };

  const voiceName = TTS_VOICE_MAP[voicePreset] || TTS_VOICE_MAP.jarvis;
  const promptText = voicePreset === "empathy" ? `Speak softly and warmly: ${text}` : text;

  const ttsQueue = ["gemini-2.5-flash-preview-tts"];
  const tried = new Set();
  let discovered = false;
  let lastDiag = "unreached";
  let lastReason = "unavailable";

  while (ttsQueue.length > 0 && tried.size < 2) {
    const model = ttsQueue.shift();
    if (!model || tried.has(model)) continue;
    tried.add(model);

    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(gemEntry.apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: promptText }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
        signal,
      }
    );

    if (!res.ok) {
      let errMsg = "";
      try {
        const j = await res.json();
        errMsg = j?.error?.message || "";
      } catch {}
      lastDiag = `${model}:${res.status}:${String(errMsg || "").slice(0, 80)}`;
      lastReason = res.status === 429 ? "quota" : res.status === 404 ? "unsupported" : `http_${res.status}`;
      try {
        console.error("[NOVA TTS]", model, res.status, String(errMsg || "").slice(0, 160));
      } catch {}

      if (res.status === 404 && !discovered) {
        discovered = true;
        const extra = await discoverGeminiTtsModels(gemEntry.apiKey, fetchImpl, signal);
        const flashTts = extra.find((m) => /flash.*tts/i.test(m) && !tried.has(m));
        if (flashTts) ttsQueue.push(flashTts);
      }
      if (res.status === 401 || res.status === 403 || res.status === 429) break;
      continue;
    }

    const data = await res.json();
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const audioPart = parts.find((p) => p?.inlineData?.data || p?.inline_data?.data);
    const inline = audioPart?.inlineData || audioPart?.inline_data;
    if (!inline?.data) {
      lastDiag = `${model}:empty_audio`;
      lastReason = "empty_audio";
      continue;
    }

    const mime = String(inline.mimeType || inline.mime_type || "audio/L16;rate=24000");
    const rawBuf = Buffer.from(inline.data, "base64");

    if (/audio\/(l16|pcm)/i.test(mime) || (!mime.includes("wav") && !mime.includes("mp3") && !mime.includes("mpeg") && !mime.includes("ogg"))) {
      const rateMatch = mime.match(/rate=(\d+)/i);
      const rate = rateMatch ? Number(rateMatch[1]) : 24000;
      const wavBuf = wrapPcmAsWav(rawBuf, rate, 1, 16);
      return {
        result: {
          audioBase64: wavBuf.toString("base64"),
          mimeType: "audio/wav",
          engine: "neural-studio",
        },
        diag: "ok",
        reason: "ok",
      };
    }

    return {
      result: {
        audioBase64: rawBuf.toString("base64"),
        mimeType: mime.split(";")[0],
        engine: "neural-studio",
      },
      diag: "ok",
      reason: "ok",
    };
  }

  return { result: null, diag: lastDiag, reason: lastReason };
}

async function synthesizeJarvisSpeech({ text, voicePreset = "jarvis" }, deps = {}) {
  const clean = cleanSpeechText(text);
  if (!clean) return null;

  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(new Error("TTS_TIMEOUT")), 5500);

  try {
    const eleven = await callElevenLabsTts(clean, voicePreset, fetchImpl, controller.signal).catch(() => null);
    if (eleven) return eleven;

    const gem = await callGeminiTts(clean, voicePreset, fetchImpl, controller.signal).catch((e) => ({
      result: null,
      diag: e?.message || "tts_err",
      reason: String(e?.message || "").includes("TIMEOUT") ? "timeout" : "network_error",
    }));
    if (gem?.result) return gem.result;

    return { ok: false, diag: gem?.diag || "unavailable", reason: gem?.reason || "unavailable" };
  } finally {
    clearTimeout(timeoutHandle);
  }
}

module.exports = {
  TTS_VOICE_MAP,
  cleanSpeechText,
  synthesizeJarvisSpeech,
  wrapPcmAsWav,
};
