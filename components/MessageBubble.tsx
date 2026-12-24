"use client";

import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CopyButton } from "./CopyButton";
import { TEXT, type Lang } from "@/lib/text";
import type { ErrorCode, Message } from "@/lib/types";

type Props = {
  message: Message;
  lang: Lang;
  finished: boolean;
  onRetry?: () => void;
};

export function MessageBubble({ message, lang, finished, onRetry }: Props) {
  const t = TEXT[lang];

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-3xl rounded-br-md bg-accent px-4 py-2.5 text-white">
          {message.content}
        </p>
      </div>
    );
  }

  if (message.error) {
    return (
      <div role="alert" className="rounded-2xl border border-red-400/50 bg-red-500/10 p-4">
        <p>{t.errors[message.content as ErrorCode] ?? t.errors.failed}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="chip mt-3">
            {t.retry}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <div className="answer">
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
            // Images from the model are not loaded, for privacy.
            img: () => null,
          }}
        >
          {message.content}
        </Markdown>
      </div>

      {!!message.sources?.length && (
        <div className="mt-3">
          <p className="mb-1.5 text-sm font-semibold text-muted">{t.sources}</p>
          <ol className="flex flex-wrap gap-2">
            {message.sources.map((s, i) => (
              <li key={s.url} className="max-w-full">
                <a href={s.url} target="_blank" rel="noopener noreferrer" title={s.title} className="chip block max-w-64 truncate">
                  [{i + 1}] {s.title}
                </a>
              </li>
            ))}
          </ol>
        </div>
      )}

      {message.model && (
        <p className="mt-2 text-xs text-muted">
          {lang === "ne" ? "मोडेल" : "Model"}: {message.model.provider === "openrouter" ? "OpenRouter" : message.model.provider === "gemini" ? "Gemini" : "Groq"} · {message.model.name}
          {message.searchProvider && ` · ${lang === "ne" ? "खोज" : "Search"}: ${message.searchProvider === "langsearch" ? "LangSearch" : message.searchProvider === "you" ? "You.com" : "Tavily"}`}
        </p>
      )}

      {finished && message.content && (
        <div className="mt-3 flex gap-2">
          <CopyButton text={message.content} label={t.copy} done={t.copied} />
          {onRetry && (
            <button type="button" onClick={onRetry} className="chip">
              {t.retry}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
