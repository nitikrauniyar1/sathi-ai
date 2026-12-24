
export type Source = {
  title: string;
  url: string;
};

export type SearchMode = "auto" | "always" | "off";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  error?: boolean;
};

/** One line of the streamed reply from /api/chat */
export type StreamEvent =
  | { type: "status"; value: "searching" | "thinking" }
  | { type: "sources"; value: Source[] }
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
