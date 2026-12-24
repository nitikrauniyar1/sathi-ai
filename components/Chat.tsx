"use client";

import { useEffect, useRef, useState } from "react";
import { Composer } from "./Composer";
import { ImageGenerator } from "./ImageGenerator";
import { MessageBubble } from "./MessageBubble";
import { useChat } from "@/hooks/useChat";
import { TEXT, type Lang } from "@/lib/text";
import type { AIProvider, SearchMode, SearchProvider } from "@/lib/types";

export function Chat() {
  const { messages, status, notice, send, retry, stop, clear } = useChat();
  const [lang, setLang] = useState<Lang>("en");
  const [mode, setMode] = useState<"chat" | "image">("chat");
  const [search, setSearch] = useState<SearchMode>("auto");
  const [provider, setProvider] = useState<AIProvider>("groq");
  const [searchProvider, setSearchProvider] = useState<SearchProvider>("auto");
  const scroller = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const t = TEXT[lang];
  const busy = status !== "idle";

  useEffect(() => {
    try {
      if (localStorage.getItem("sathi-lang") === "ne") setLang("ne");
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    try {
      const savedProvider = localStorage.getItem("sathi-ai-provider");
      const savedSearchProvider = localStorage.getItem("sathi-search-provider");
      if (savedProvider === "groq" || savedProvider === "gemini" || savedProvider === "openrouter") {
        setProvider(savedProvider);
      }
      if (savedSearchProvider === "auto" || savedSearchProvider === "tavily" || savedSearchProvider === "langsearch" || savedSearchProvider === "you") {
        setSearchProvider(savedSearchProvider);
      }
    } catch {}
  }, []);

  // Follow the answer while it is written, unless the user scrolled up to read.
  useEffect(() => {
    const el = scroller.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  function toggleLang() {
    const next: Lang = lang === "en" ? "ne" : "en";
    setLang(next);
    try {
      localStorage.setItem("sathi-lang", next);
    } catch {}
  }

  function ask(text: string, attachment?: { name: string; type: string; data: string }) {
    stickToBottom.current = true;
    send(text, search, provider, searchProvider, attachment);
  }

  function changeProvider(value: AIProvider) {
    setProvider(value);
    try {
      localStorage.setItem("sathi-ai-provider", value);
    } catch {}
  }

  function changeSearchProvider(value: SearchProvider) {
    setSearchProvider(value);
    try {
      localStorage.setItem("sathi-search-provider", value);
    } catch {}
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span aria-hidden className="grid size-10 place-items-center rounded-2xl bg-accent text-lg font-bold text-white">सा</span>
            <div>
              <h1 className="font-bold leading-tight">Sathi AI</h1>
              <p className="text-xs text-muted">{t.tagline}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <div role="group" aria-label={t.generationMode} className="flex rounded-full border border-line p-0.5">
              {(["chat", "image"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-sm ${mode === value ? "bg-accent text-white" : "text-muted"}`}
                >
                  {value === "chat" ? t.chatMode : t.imageMode}
                </button>
              ))}
            </div>
            <button type="button" onClick={toggleLang} className="chip">
              {lang === "en" ? "नेपाली" : "English"}
            </button>
            {mode === "chat" && messages.length > 0 && (
              <button type="button" onClick={clear} className="chip">
                + {t.newChat}
              </button>
            )}
          </div>
        </div>
      </header>

      <div hidden={mode !== "chat"} className="flex min-h-0 flex-1 flex-col">
        <div
          ref={scroller}
          onScroll={(e) => {
            const el = e.currentTarget;
            stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="flex-1 overflow-y-auto"
        >
          <main className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-6 px-4 py-6">
            {messages.length === 0 ? (
              <div className="my-auto text-center">
                <h2 className="text-2xl font-bold sm:text-3xl">{t.hello}</h2>
                <p className="mx-auto mt-3 max-w-md text-muted">{t.intro}</p>
                <div className="mt-8 grid gap-3 text-left sm:grid-cols-2">
                  {t.examples.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => ask(example)}
                      className="cursor-pointer rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-accent"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, i) => {
                const isLast = i === messages.length - 1;
                return (
                  <MessageBubble
                    key={m.id}
                    message={m}
                    lang={lang}
                    finished={!isLast || !busy}
                    onRetry={isLast && !busy ? () => retry(search, provider, searchProvider) : undefined}
                  />
                );
              })
            )}

            {notice && <p className="text-sm text-amber-600 dark:text-amber-400">⚠ {t.notices[notice]}</p>}

            {(status === "searching" || status === "thinking") && (
              <p role="status" className="animate-pulse text-muted">
                {status === "searching" ? t.searching : t.thinking}
              </p>
            )}
          </main>
        </div>

        <footer className="mx-auto w-full max-w-3xl px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Composer
            lang={lang}
            busy={busy}
            search={search}
            provider={provider}
            searchProvider={searchProvider}
            onSearchChange={setSearch}
            onProviderChange={changeProvider}
            onSearchProviderChange={changeSearchProvider}
            onSend={ask}
            onStop={stop}
          />
          <p className="mt-2 text-center text-xs text-muted">{t.disclaimer}</p>
        </footer>
      </div>
      <main hidden={mode !== "image"} className="flex-1 overflow-y-auto">
        <ImageGenerator lang={lang} />
      </main>
    </div>
  );
}
