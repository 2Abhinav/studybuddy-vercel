export async function fetchYoutubeTranscript(url: string): Promise<{ ok: boolean; transcript?: string; error?: string }> {
  const r = await fetch(`/api/youtube?url=${encodeURIComponent(url)}`);
  const res = await r.json();
  if (!r.ok) return { ok: false, error: res.error || "Unable to fetch captions" };
  return { ok: true, transcript: res.transcript };
}
