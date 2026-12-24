"use client";

import { useEffect, useRef, useState } from "react";
import { TEXT, type Lang } from "@/lib/text";
import type { AIProvider, SearchMode, SearchProvider } from "@/lib/types";

type Props = {
  lang: Lang;
  busy: boolean;
  search: SearchMode;
  provider: AIProvider;
  searchProvider: SearchProvider;
  onSearchChange: (mode: SearchMode) => void;
  onProviderChange: (provider: AIProvider) => void;
  onSearchProviderChange: (provider: SearchProvider) => void;
  onSend: (text: string, attachment?: { name: string; type: string; data: string }) => void;
  onStop: () => void;
};

export function Composer({
  lang,
  busy,
  search,
  provider,
  searchProvider,
  onSearchChange,
  onProviderChange,
  onSearchProviderChange,
  onSend,
  onStop,
}: Props) {
  const t = TEXT[lang];
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const filePicker = useRef<HTMLInputElement>(null);

  // Grow the box as the user types.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

  async function submit() {
    if (busy || (!text.trim() && !file)) return;
    const content = text.trim() || (lang === "ne" ? "यो फाइलको सारांश दिनुहोस्।" : "Please summarize this file.");
    let attachment: { name: string; type: string; data: string } | undefined;
    if (file) {
      try {
        const data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });
        attachment = { name: file.name, type: file.type, data };
      } catch {
        setFileError(t.fileReadError);
        return;
      }
    }
    onSend(content, attachment);
    setText("");
    setFile(null);
    setFileError("");
    if (filePicker.current) filePicker.current.value = "";
  }

  function selectFile(selected: File | undefined) {
    setFileError("");
    if (!selected) return;
    if (selected.size > 20_000_000) {
      setFileError(t.fileSizeError);
      return;
    }
    setFile(selected);
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="rounded-3xl border border-line bg-surface p-3 shadow-lg shadow-black/5 focus-within:border-accent"
    >
      <textarea
        ref={box}
        value={text}
        rows={1}
        maxLength={4000}
        aria-label={t.placeholder}
        placeholder={t.placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // Enter sends on computers. On phones Enter makes a new line.
          const touch = window.matchMedia("(pointer: coarse)").matches;
          if (e.key === "Enter" && !e.shiftKey && !touch && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        className="w-full resize-none bg-transparent px-2 py-1 outline-none placeholder:text-muted"
      />

      {file && (
        <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-black/5 px-3 py-2 text-sm dark:bg-white/5">
          <span className="truncate">📎 {file.name}</span>
          <button
            type="button"
            aria-label={t.removeFile}
            onClick={() => {
              setFile(null);
              setFileError("");
              if (filePicker.current) filePicker.current.value = "";
            }}
            className="shrink-0 text-muted hover:text-foreground"
          >
            {t.removeFile}
          </button>
        </div>
      )}
      {fileError && <p role="alert" className="mt-2 text-sm text-red-600">{fileError}</p>}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label className="flex items-center gap-1 text-xs text-muted">
            {t.aiProvider}
            <select
              value={provider}
              disabled={busy}
              onChange={(event) => onProviderChange(event.target.value as AIProvider)}
              className="max-w-32 rounded-full border border-line bg-surface px-2 py-1.5 text-foreground disabled:opacity-50"
            >
              <option value="groq">Groq</option>
              <option value="gemini">Gemini</option>
              <option value="openrouter">OpenRouter</option>
            </select>
          </label>
          <span className="text-muted">🌐 {t.webSearch}</span>
          <div role="group" aria-label={t.webSearch} className="flex rounded-full border border-line p-0.5">
            {(["auto", "always", "off"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={search === mode}
                onClick={() => onSearchChange(mode)}
                className={`cursor-pointer rounded-full px-2.5 py-1 ${search === mode ? "bg-accent text-white" : "text-muted"}`}
              >
                {t.modes[mode]}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1 text-xs text-muted">
            {t.searchProvider}
            <select
            value={searchProvider}
            disabled={busy}
            onChange={(event) => onSearchProviderChange(event.target.value as SearchProvider)}
            className="max-w-44 rounded-full border border-line bg-surface px-2 py-1.5 text-foreground disabled:opacity-50"
            >
            <option value="auto">{t.searchProviders.auto}</option>
            <option value="tavily">{t.searchProviders.tavily}</option>
            <option value="langsearch">{t.searchProviders.langsearch}</option>
            <option value="you">{t.searchProviders.you}</option>
            </select>
          </label>
          <input
            ref={filePicker}
            type="file"
            accept="*/*"
            className="sr-only"
            tabIndex={-1}
            aria-label={t.attachFile}
            onChange={(event) => selectFile(event.currentTarget.files?.[0])}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => filePicker.current?.click()}
            className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-muted disabled:opacity-40"
          >
            📎 {t.attachFile}
          </button>
          <span className="basis-full text-xs text-muted">{t.geminiUsageNote}</span>
        </div>

        {busy ? (
          <button type="button" onClick={onStop} className="ml-auto cursor-pointer rounded-full border border-line px-5 py-2 font-semibold">
            ■ {t.stop}
          </button>
        ) : (
          <button
            type="submit"
            disabled={!text.trim() && !file}
            className="ml-auto cursor-pointer rounded-full bg-accent px-5 py-2 font-semibold text-white disabled:cursor-default disabled:opacity-40"
          >
            {t.send} ↑
          </button>
        )}
      </div>
    </form>
  );
}
