// Vercel Serverless Function: YouTube Caption Transcript Extractor

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

module.exports = async (req, res) => {
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const url = (req.query?.url || body.url || "").trim();
    const match = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([A-Za-z0-9_-]{11})/);
    if (!match) {
      return res.status(400).json({ error: "Provide a valid YouTube video URL." });
    }
    const vid = match[1];

    const pageRes = await fetch(`https://www.youtube.com/watch?v=${vid}`, {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
    });
    const html = await pageRes.text();
    const capMatch = html.match(/"captionTracks":(\[.*?\])/);
    if (!capMatch) {
      return res.status(404).json({ error: "No captions available for this video." });
    }

    const tracks = JSON.parse(capMatch[1]);
    if (!tracks.length) {
      return res.status(404).json({ error: "Caption tracks list is empty." });
    }
    const enTrack = tracks.find((t) => String(t.languageCode || "").startsWith("en")) || tracks[0];
    const xmlRes = await fetch(enTrack.baseUrl);
    const xml = await xmlRes.text();

    const segments = [];
    const re = /<text[^>]*>([\s\S]*?)<\/text>/g;
    let m;
    while ((m = re.exec(xml)) !== null) {
      const cleaned = decodeHtml(m[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
      if (cleaned) segments.push(cleaned);
    }

    if (!segments.length) {
      return res.status(404).json({ error: "Transcript is empty." });
    }
    return res.status(200).json({ transcript: segments.join(" ") });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to fetch YouTube transcript." });
  }
};
