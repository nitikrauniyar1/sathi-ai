export const maxDuration = 60;

const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_PROMPT_LENGTH = 2048;
const MAX_IMAGES_PER_MINUTE = 5;
const MAX_IMAGE_LENGTH = 24_000_000;

const hits = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_IMAGES_PER_MINUTE;
}

function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  if (!accountId || !apiToken) return errorResponse("not-configured", 503);

  const body: unknown = await request.json().catch(() => null);
  const prompt =
    body && typeof body === "object" && "prompt" in body && typeof body.prompt === "string"
      ? body.prompt.trim()
      : "";
  if (!prompt || prompt.length > MAX_PROMPT_LENGTH) {
    return errorResponse("invalid-prompt", 400);
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (tooMany(ip)) return errorResponse("rate-limit", 429);

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${MODEL}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(55_000)]),
        cache: "no-store",
      },
    );

    if (response.status === 401 || response.status === 403) {
      console.error(`[image-generation] Cloudflare rejected credentials (${response.status}).`);
      return errorResponse("cloudflare-auth", 502);
    }
    if (response.status === 429) {
      console.error("[image-generation] Cloudflare rate or usage limit reached.");
      return errorResponse("quota", 429);
    }
    if (!response.ok) {
      console.error(`[image-generation] Cloudflare returned ${response.status}.`);
      return errorResponse("upstream", 502);
    }

    const result: unknown = await response.json();
    const image =
      result && typeof result === "object" && "result" in result &&
      result.result && typeof result.result === "object" &&
      "image" in result.result && typeof result.result.image === "string"
        ? result.result.image
        : "";
    if (
      !image ||
      image.length > MAX_IMAGE_LENGTH ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(image)
    ) {
      console.error("[image-generation] Cloudflare returned an invalid image payload.");
      return errorResponse("upstream", 502);
    }

    return Response.json(
      { image: `data:image/jpeg;base64,${image}` },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (request.signal.aborted) return errorResponse("failed", 499);
    if (error instanceof DOMException && error.name === "TimeoutError") {
      console.error("[image-generation] Cloudflare request timed out.");
      return errorResponse("timeout", 504);
    }
    console.error("[image-generation] Image request failed:", error);
    return errorResponse("failed", 502);
  }
}
