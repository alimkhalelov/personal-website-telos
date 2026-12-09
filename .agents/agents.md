# Project Memory

## Vision
Minimalistic personal portfolio website with articles for a Demiurge/Vibecoder (Alimzhan). Built on Next.js 15 (App Router), Tailwind CSS v4. Focus on SEO/GEO, clean Avant-Garde minimalism (dark theme default, `next-themes` added).

## Architecture (Demiurge CMS)
- **Framework**: Next.js (App Router)
- **Styling**: Tailwind CSS v4, custom minimalist dark theme.
- **CMS**: **Outstatic** (Git-backed CMS) will be integrated to fulfill the "any device, password+2FA" requirement (via GitHub auth).
- **AI Drafting**: Custom `/admin/draft` feature using Vercel AI SDK **5** (`ai@6.x`, `@ai-sdk/react@3.x`). Built-in "Grill Me" and "Humanizer" flows.
  - ⚠️ **CRITICAL**: `useChat` (SDK 5) uses `sendMessage({text})`, NOT `append({role, content})`. Server must return `toUIMessageStreamResponse()` (SSE + JSON). `toDataStreamResponse()` does NOT exist. Messages are `UIMessage` with `parts[]`, NOT `{content}`. Use `convertToModelMessages()` in route handlers.
- **Typography**: Google Sans fallback (Outfit / Geist Mono).

## Catalog / Index
- `src/app/admin/draft`: AI Drafting room.
- `src/app/blog/[slug]`: MDX renderer.
- `src/app/projects/[slug]`: Showcase project & skill engine with 16:9 visualizer, SDD specs, and live demos.
- `src/components/projects/app-store-project-card.tsx`: App Store project card with support for 9:16 (mobile) and 16:9 (widescreen) horizontal screenshot carousels.
- `public/projects/ocus`: 16:9 panoramic App Store marketing screenshots & authentic brand icon for unified Ocus (Landing & Platform).
- `public/projects/residual-intellect`: 16:9 widescreen screenshots & authentic brand icon for Residual Intellect (Telegram Channel Promo Landing).
- `public/projects/goal-classifier`: 16:9 widescreen screenshots & authentic brand icon for Plain — The Simple Planner (Minimalist Goal Clarification & Execution Diagnosis Workspace).
- `public/projects/rabbithole`: 16:9 widescreen screenshots, video posters, and brand icon for Rabbithole (Living Apps Feed and FigJam Canvas Studio) paired with 6 videos hosted on Vercel Blob CDN.
- `public/projects/rbth-agent-platform`: Compressed 720p30 launch video, WebP poster/screenshots, and squircle SVG icon for Agent Platform (What if you can ship with AI agents like you scroll social media posts?).
- `public/projects/voice-refinery`: 16:9 WebP screenshots and borderless squircle SVG icon for Voice Refinery (`https://alimkhalelov.github.io/voice-refinery/`).
- `src/content/tailored-profiles.json` & `src/app/{vendo,rosebud,opencrawl,pally,pluto,propello,elbic}/page.tsx`: Tailored `noindex` outreach portfolio routes backed by `TailoredPortfolioPage`, synced PDF resumes (`public/2026_Alim_Khalelov_*_Resume.pdf`), and `VALID_OUTREACH_TARGETS` in `src/lib/email-pixel.ts`.
- `src/components/resume/resume-section.tsx`: Authentic Resume section with executive profile, work history, skill domains, education, honors, and direct PDF downloads.
- `content/articles`: Local Markdown files (until Outstatic fully configured).
- **AI-Wiki Master Hook:** When capturing user intent/requirements (`raw/`), compiling project documentation (`wiki/`), recording architectural invariants, or managing the wiki portal — read `.agents/skills/wiki/SKILL.md` and follow its master router.
- **Showcase Project Builder Hook:** When adding, formatting, or updating new flagship projects, agent skills, visual tools, or generative databases on the personal website — read `.agents/skills/showcase-project-builder/SKILL.md` and follow its 5-step protocol (Generative Thumbnail, Initiation Date/timeAgo, Title, Live Demo runner, 16:9 Skill Visualizer SVG, SDD Architecture, Build & TDD Checklists, and multi-channel auto-wiring in `projects-data.ts` and `wiki.ts`).




## Current Roadmap
- [x] Initial setup (Next.js, Tailwind).
- [x] Configure Dark/Light Minimalist Theme & Typography.
- [x] Implement Main Page & Blog listing.
- [x] Implement MDX CMS system.
- [x] Build AI Drafting Room UI (Grill Me flow).
- [ ] Connect Outstatic for CMS + Auth.
- [ ] Add i18n auto-translation flows.
- [x] Refine landing UI typography and rename blog section.
- [x] Add Pet-Projects Labs gallery UI and prepare pixel hamster placeholder.
- [x] Build personal website public wiki page (/wiki) adhering to /wiki standard.
- [x] Implement showcase strip on home page & dedicated pages for 4 skills/projects (/wiki, /presentation, /skill-visualizer, StyleRef).
- [x] Refactor /projects into 4 Global Sections (Specs, Plan, Build, Tests) with 1-click AI prompt copy buttons, large icon-free TL;DR, and fullscreen architecture modal.
- [x] Integrate Bloobs Aesthetic Matrix (/bloobs-styles) with 10 generative styles, animated reference loop, and instant prompt recipes.
- [x] Integrate /teamwork-preview and /boost showcase projects with 16:9 vector visualizers, SDD specs, interactive simulators, and public wiki integration.
- [x] Publish unified Ocus (/projects/ocus) in 16:9 App Store layout uniting Landing & Platform with authentic brand logo, panoramic ASO screenshots, and live runners.
- [x] Integrate Residual Intellect (/projects/residual-intellect) in 16:9 App Store layout with authentic icon, 5 widescreen screenshots, live portal runner, and public wiki specs.
- [x] Integrate Goal Classifier (/projects/goal-classifier) in 16:9 App Store layout with four-dimension target icon, 5 widescreen screenshots, live workspace runner, and public wiki specs.
- [x] Publish Rabbithole (/projects/rabbithole) in 16:9 App Store layout with 4 Vercel Blob CDN videos, 16:9 screenshots, live rbth.vercel.app runner, and public wiki specs.
- [x] Publish Agent Platform (/projects/rbth-agent-platform) in 16:9 App Store layout with compressed launch video, WebP screenshots, live GitHub Pages runner, and public wiki specs.
- [x] Replace hidden voice-audit with public Voice Refinery (/projects/voice-refinery) in 16:9 App Store layout, synced with /elbic and 2026_Alim_Khalelov_Voice_AI_PM_Resume.pdf.

## Known Issues & Fixes
- **No "&" in App Descriptions**: Never use the ampersand symbol (`&`) in app descriptions, subtitles, or headlines (write `and` or natural phrasing instead).
- **Vercel AI Streaming**: When streaming raw text back to the client, `result.textStream` (an `AsyncIterable`) MUST be explicitly wrapped in a standard `ReadableStream` on the server before passing to `new Response()`. Passing `AsyncIterable` directly causes Vercel serverless functions to either throw a 500 error or buffer the response and timeout after 10-15s.
- **Fast-Path Latency Budget**: For asset/media copying and UI wiring tasks, do NOT run open-ended codebase searches or read third-party builder source code. Wire targets directly in single turn. Use `Critic: fast-path` or `Model: flash_lite` to eliminate 10+ minute review stalls.
- 2026-12-08 13:46 [710436e6] (frust=1.88/4 lesson=1.08/3 corr=0.88 scope=global) "верни как было"
- 2026-12-08 15:53 [710436e6] (frust=1.40/4 lesson=1.86/3 corr=0.75 scope=project) "мне кажется UI сильно перегружен UI элементами и текстом, хочется гиперминимализм, и чтобы все умещалось в один горизонтальный экран, и адаптивная верстка под мобилку вертикально. Хочется чтобы с черного экрана начиналось, и progressive disclosure элемент за элементом появлялись, те которые в worklow pipeline порядке появления, аналогия как машина голдберга, а не просто что элементы появляются дру"
- `[?] [Pure Void, Crisp Native-Res Pixel Craft & Causal Loop]`: Render on `#000000` inside `100dvh` (`overflow: hidden`) using native-DPR sharp rectangle snapping (never low-res CSS stretch blur) and zero HUD cards/navbars/chat bubbles; spawn fresh walking callers per wave, boxless non-overlapping belt words, vertical Sieve+Suction drop across lanes, 1 spinning saw blade per lane with juicy particle bursts, true pure-black Rube Goldberg reveal (1 lane scaling to 3 Hospital/Bank/Telecom lanes -> human approval -> clean circular loop reset), and warm soft-enveloped speech audio.
- 2026-12-09 14:03 [710436e6] (frust=2.52/4 lesson=1.31/3 corr=0.95 scope=project) "стало хуже. Давай как предыдущая вресия но с моими точечнвми изменениями выше, давай больницу банк и телеком справа от конвеееров распологать (мб как иконки на штуках откуда выходет конвеер?), т.е. 3 конвеера друг под другом, т.е. сперва один конвеер belt потом когда ускорение и что их несколько нужно показать, то другие добавляются. Звучать это не должно так противно как сейчас. Текст сложнее ста"
- 2026-12-09 14:25 [710436e6] (frust=2.11/4 lesson=1.58/3 corr=0.90 scope=project) "какой то странный фильтр появился поверх, который размывает. люди должны быть каждый раз новые приходить с новой волной. Текста сложно читать стало сверху может их без подложки делать и не накладывать друг на друга? Может не как поршень который сдвигает, а фильтр который затягивает? и сито об которое слово останавливается и падает? 2 blades для трех потоков мало и криво, не вижу juicy effects part"
