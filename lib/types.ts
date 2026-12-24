
export type Source = {
  title: string;
  url: string;
};

export type SearchMode = "auto" | "always" | "off";
export type AIProvider = "groq" | "gemini" | "openrouter";
export type SearchProvider = "auto" | "tavily" | "langsearch" | "you";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  model?: { provider: AIProvider; name: string };
  searchProvider?: Exclude<SearchProvider, "auto">;
  error?: boolean;
};

/** One line of the streamed reply from /api/chat */
export type StreamEvent =
  | { type: "status"; value: "searching" | "thinking" }
  | { type: "sources"; value: Source[] }
  | { type: "model"; value: { provider: AIProvider; name: string } }
  | { type: "search-provider"; value: Exclude<SearchProvider, "auto"> }
  | { type: "notice"; value: "no-search-key" | "search-failed" }
  | { type: "text"; value: string }
  | { type: "error"; value: ErrorCode };

export type ErrorCode =
  | "no-key"
  | "bad-key"
  | "rate-limit"
  | "unavailable"
  | "file-error"
  | "failed";
