"use client";

import { useEffect, useRef, useState } from "react";
import { TEXT, type Lang } from "@/lib/text";

type ImageError =
  | "not-configured"
  | "invalid-prompt"
  | "rate-limit"
  | "quota"
  | "cloudflare-auth"
  | "upstream"
  | "timeout"
  | "failed";

function isImageError(value: unknown): value is ImageError {
  return typeof value === "string" && [
    "not-configured",
    "invalid-prompt",
    "rate-limit",
    "quota",
    "cloudflare-auth",
    "upstream",
    "timeout",
    "failed",
  ].includes(value);
}

export function ImageGenerator({ lang }: { lang: Lang }) {
  const t = TEXT[lang];
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState("");
  const [error, setError] = useState<ImageError | null>(null);
  const [loading, setLoading] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => () => activeRequest.current?.abort(), []);

  async function generate() {
    const description = prompt.trim();
    if (!description || loading) return;

    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError(null);
    setImage("");

    try {
      const response = await fetch("/api/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: description }),
        signal: controller.signal,
      });
      const result: unknown = await response.json().catch(() => null);
      if (
        !response.ok ||
        !result ||
        typeof result !== "object" ||
        !("image" in result) ||
        typeof result.image !== "string"
      ) {
        const code =
          result && typeof result === "object" && "error" in result
            ? result.error
            : undefined;
        setError(isImageError(code) ? code : "failed");
        return;
      }
      setImage(result.image);
    } catch {
      if (!controller.signal.aborted) setError("failed");
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setLoading(false);
      }
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-8">
      <div>
        <h2 className="text-2xl font-bold">{t.imageTitle}</h2>
        <p className="mt-2 text-sm text-muted">{t.imageIntro}</p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          generate();
        }}
        className="rounded-3xl border border-line bg-surface p-3 shadow-lg shadow-black/5 focus-within:border-accent"
      >
        <textarea
          value={prompt}
          maxLength={2048}
          rows={3}
          aria-label={t.imagePrompt}
          placeholder={t.imagePrompt}
          onChange={(event) => setPrompt(event.target.value)}
          className="w-full resize-y bg-transparent px-2 py-1 outline-none placeholder:text-muted"
        />
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <p className="text-xs text-muted">{t.imageFreeNote}</p>
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="ml-auto cursor-pointer rounded-full bg-accent px-5 py-2 font-semibold text-white disabled:cursor-default disabled:opacity-40"
          >
            {loading ? t.imageGenerating : t.imageGenerate}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="rounded-xl border border-red-400/50 bg-red-500/10 p-3 text-sm">
          {t.imageErrors[error]}
        </p>
      )}

      {loading && <p role="status" className="animate-pulse text-center text-muted">{t.imageGenerating}</p>}

      {image && (
        <figure className="overflow-hidden rounded-2xl border border-line bg-surface">
          {/* Cloudflare returns a base64 image, displayed directly without remote image loading. */}
          <img src={image} alt={prompt} className="h-auto w-full" />
          <figcaption className="flex flex-wrap items-center justify-between gap-3 p-3">
            <p className="min-w-0 flex-1 text-sm text-muted">{prompt}</p>
            <a
              href={image}
              download="sathi-ai-image.jpg"
              className="chip shrink-0"
            >
              {t.imageDownload}
            </a>
          </figcaption>
        </figure>
      )}
    </section>
  );
}
