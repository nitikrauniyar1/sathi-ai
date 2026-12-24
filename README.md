# Sathi AI (साथी)

A simple chatbot in English and Nepali, with web search and image generation.
Built with Next.js 16, React 19, Tailwind CSS 4 and TypeScript 7.

## Start in 4 steps

1. Install **Node.js** (LTS version, 20.9 or newer) from https://nodejs.org
2. Open this folder in a terminal (in VS Code: **Terminal > New Terminal**) and run:

       npm install

3. Open the file **.env.local** and paste your keys (see below).
4. Run:

       npm run dev

   Then open http://localhost:3000

After changing a key, stop the app (Ctrl + C) and run `npm run dev` again.

## Get your free keys (no payment card needed for Groq and Tavily)

### 1. Groq: the AI brain (recommended, very fast)
1. Go to https://console.groq.com/keys
2. Sign in with Google, GitHub or email.
3. Click **Create API Key**, give it any name and copy it (it starts with `gsk_`).
4. Paste it: `GROQ_API_KEY=gsk_...`

### 2. Tavily: primary web search
1. Go to https://app.tavily.com and sign in.
2. Copy the API key shown (it starts with `tvly-`).
3. Paste it: `TAVILY_API_KEY=tvly-...`

### 3. Google Gemini: attachments and search-grounded answers
1. Go to https://aistudio.google.com/apikey
2. Click **Create API key** and copy it.
3. Paste it: `GEMINI_API_KEY=...`

### 4. OpenRouter: last AI fallback
1. Create a key at https://openrouter.ai/keys.
2. Paste it: `OPENROUTER_API_KEY=...`
3. By default, the app uses OpenRouter's `openrouter/free` model router.

### 5. LangSearch: backup web search
1. Create a key at https://langsearch.com/dashboard.
2. Paste it: `LANGSEARCH_API_KEY=...`

### 6. You.com: final web-search fallback
1. Create a key at https://you.com/platform.
2. Paste it: `YDC_API_KEY=...`

### 7. Cloudflare Workers AI: image generation
1. Open **Workers AI** in the Cloudflare dashboard and create a Workers AI API token with **Workers AI - Read** and **Workers AI - Edit** permissions.
2. Copy your Cloudflare **Account ID** and add both values to `.env.local`:

       CLOUDFLARE_ACCOUNT_ID=...
       CLOUDFLARE_API_TOKEN=...

3. Restart the app, choose **Create image**, enter a description, and select **Generate image**. The app uses Cloudflare's `@cf/black-forest-labs/flux-1-schnell` model.

Workers AI includes 10,000 Neurons per day at no charge. On the Workers Paid plan, usage above that allocation is billed at $0.011 per 1,000 Neurons; on the Free plan, requests fail after the free allocation. See [Cloudflare's current pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) and monitor usage in the Workers AI dashboard.

Choose Groq, Gemini, or OpenRouter in the chat controls. Groq is the default. Gemini is automatically used for attachments and searched answers. For other answers, the selected AI is tried first, then the other configured providers; OpenRouter is last by default. Each answer shows the actual provider/model and the search provider used.

Search defaults to Tavily, then tries LangSearch, then You.com if earlier services are not configured, error, or return no usable results. The search dropdown lets you choose which provider is tried first; it still falls back to the others.

## Free limits (checked December 2026; they can change)

| Service | Free limit |
|---|---|
| Groq, per model | about 100 questions a day, 10 a minute, and a limit on text length |
| Tavily | 1,000 searches a month |
| Gemini | see your limits in Google AI Studio |
| OpenRouter free models | availability and limits vary by model |
| LangSearch | free daily token allowance; see the dashboard |
| You.com | account credits and usage-based pricing; see the dashboard |
| Cloudflare Workers AI | 10,000 Neurons per day; see [current pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) |

The app tries two Groq models one after the other, which gives you more room.
Free limits are good for learning and demos, **not for a large public audience**.

On the Gemini free tier, Google may use chats to improve its products.
Do not type private information.

## Web search button

- **Auto**: searches when the question seems to need fresh information.
- **Always**: searches every time. Use this if Auto misses something.
- **Off**: never searches.
- Choose **Auto (Tavily → LangSearch → You.com)** or set a preferred search provider.

## Put it online (free)

1. Upload the folder to GitHub (`.env.local` is skipped automatically, so your keys stay private).
2. Import the repository at https://vercel.com
3. Add the same keys under **Environment Variables**, then deploy.

## Change things

| What | Where |
|---|---|
| Name, texts, example questions | `lib/text.ts` and `components/Chat.tsx` |
| Colors | top of `app/globals.css` |
| How the AI behaves | `systemPrompt` in `app/api/chat/route.ts` |
| AI models and image generation | see `.env.example` and `app/api/images/route.ts` |

## Folders

    app/          page, style, chat API and image-generation API
    components/   chat screen, image generator, message and input box
    hooks/        chat logic
    lib/          AI connection, web search, texts

## Problems?

| Problem | Fix |
|---|---|
| "AI key is missing" | Put the key in `.env.local`, save, restart |
| "AI key is not working" | Copy the key again, without spaces or quotes |
| "Too many questions" | Wait a minute; if it continues, the daily limit is used up |
| `npm` is not recognized | Install Node.js, then reopen the terminal |
| Model stopped working | Set a newer model name as shown in `.env.example` |
# sathi-ai
