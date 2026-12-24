"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AIProvider, ErrorCode, Message, SearchMode, SearchProvider, StreamEvent } from "@/lib/types";

const STORAGE_KEY = "sathi-chat";

export type Status = "idle" | "searching" | "thinking" | "writing";
export type Notice = "no-search-key" | "search-failed" | null;

const newId = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [notice, setNotice] = useState<Notice>(null);
  const [loaded, setLoaded] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const attachments = useRef(new Map<string, { name: string; type: string; data: string }>());

  // Restore the last chat from this browser.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(saved)) setMessages(saved);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || status !== "idle") return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {}
  }, [messages, status, loaded]);

  const run = useCallback(async (
    history: Message[],
    search: SearchMode,
    provider: AIProvider,
    searchProvider: SearchProvider,
    attachment?: { name: string; type: string; data: string },
  ) => {
    const controller = new AbortController();
    abort.current = controller;
    const reply: Message = { id: newId(), role: "assistant", content: "" };
    const show = () => setMessages([...history, { ...reply }]);

    setNotice(null);
    setStatus("thinking");
    show();

    const fail = (code: ErrorCode) => {
      reply.error = true;
      reply.content = code;
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          search,
          provider,
          searchProvider,
          attachment,
          messages: history
            .filter((m) => !m.error)
            .map(({ role, content }) => ({ role, content })),
        }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        if (res.status === 415) fail("file-error");
        else throw new Error("Request failed");
      } else {

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop()!;

        for (const line of lines) {
          if (!line) continue;
          const event = JSON.parse(line) as StreamEvent;
          if (event.type === "status") setStatus(event.value);
          if (event.type === "notice") setNotice(event.value);
          if (event.type === "sources") reply.sources = event.value;
          if (event.type === "model") reply.model = event.value;
          if (event.type === "search-provider") reply.searchProvider = event.value;
          if (event.type === "text") {
            setStatus("writing");
            reply.content += event.value;
          }
          if (event.type === "error") fail(event.value);
        }
        show();
      }
      if (!reply.content) fail("failed");
      }
    } catch {
      if (!controller.signal.aborted && !reply.error) fail("failed");
    }

    // A newer chat may have started while this one was finishing.
    if (abort.current !== controller) return;
    if (reply.content) show();
    else setMessages(history);
    setStatus("idle");
  }, []);

  const send = (
    text: string,
    search: SearchMode,
    provider: AIProvider,
    searchProvider: SearchProvider,
    attachment?: { name: string; type: string; data: string },
  ) => {
    const content = text.trim();
    if (!content || status !== "idle") return;
    const id = newId();
    const userContent = attachment ? `${content}\n\n[Attached file: ${attachment.name}]` : content;
    if (attachment) attachments.current.set(id, attachment);
    run([...messages, { id, role: "user", content: userContent }], search, provider, searchProvider, attachment);
  };

  const retry = (search: SearchMode, provider: AIProvider, searchProvider: SearchProvider) => {
    if (status !== "idle") return;
    const lastUser = messages.findLastIndex((m) => m.role === "user");
    if (lastUser >= 0) {
      const message = messages[lastUser];
      run(messages.slice(0, lastUser + 1), search, provider, searchProvider, attachments.current.get(message.id));
    }
  };

  const stop = () => abort.current?.abort();

  const clear = () => {
    abort.current?.abort();
    abort.current = null;
    attachments.current.clear();
    setMessages([]);
    setNotice(null);
    setStatus("idle");
  };

  return { messages, status, notice, send, retry, stop, clear };
}
