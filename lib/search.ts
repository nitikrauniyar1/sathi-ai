import type { Source } from "./types";

export type SearchResult = Source & { content: string };

// Auto mode searches for changing facts, direct requests to look things up, and
// questions that depend on a specific person, place, organization, or product.
const FRESH_WORDS =
  /\b(latest|today|tonight|yesterday|tomorrow|now|current(ly)?|recent(ly)?|news|price|rate|cost|weather|score|result|election|who won|release[ds]?|update[ds]?|schedule|this (week|month|year)|202[0-9]|208[0-9]|aaja|hijo|bholi|ahile|samachar|bhau|mausam|pachillo)\b/i;

const LOOKUP_REQUEST =
  /\b(search (the )?(web|internet|online)|look (it )?up|find (out )?online|sources?|citations?|reference(s)?)\b/i;

const SPECIFIC_FACT =
  /\b(who is|who was|when did|when was|where is|where are|where was|how much is|how much does|how many|is .{2,80} still|availability of|price of|reviews? of|about .{2,80})\b/i;

const FRESH_NEPALI =
  /(आज|हिजो|भोलि|अहिले|हाल|समाचार|भाउ|मूल्य|दर|मौसम|पछिल्लो|नयाँ|नतिजा|चुनाव|निर्वाचन|को हो|को हुन्|कहाँ छ|कहाँ छन्|कति छ|कति पर्छ)/;

export async function webSearch(query: string, apiKey: string): Promise<SearchResult[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      query: query.slice(0, 380),
      search_depth: "basic",
      max_results: 5,
    }),
    signal: AbortSignal.timeout(12_000),
  });

  if (!res.ok) throw new Error(`Search failed with status ${res.status}`);

  const data = (await res.json()) as {
    results?: { title?: string; url?: string; content?: string }[];
  };

  return (data.results ?? [])
    .filter((r) => r.url && /^https?:\/\//.test(r.url))
    .map((r) => ({
      title: r.title || r.url!,
      url: r.url!,
      content: (r.content ?? "").slice(0, 700),
    }));
}

export function needsSearch(question: string): boolean {
  return FRESH_WORDS.test(question) || LOOKUP_REQUEST.test(question) || SPECIFIC_FACT.test(question) || FRESH_NEPALI.test(question);
}
