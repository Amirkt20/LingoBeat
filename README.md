# LingoBeat

![An evening over London](london.webp)

An English study app for Persian speakers. Read and listen at your level, watch illustrated short films, play with new words and bring difficult phrases back as flashcards.

## راه‌اندازی سریع

برای اجرای نسخهٔ شخصی، پوشهٔ پروژه را کامل دانلود کن و فایل اصلی اچ‌تی‌ام‌ال را در مرورگر باز کن. سطح اولیه متوسط است. از منوی زبان در صفحهٔ اصلی می‌تونی سطح دیگری را انتخاب کنی.

برای شروع مکالمه، صفحهٔ مربی رو باز کن و دکمهٔ آماده‌سازی رو بزن. بار اول حداکثر حدود ۲۳۷ مگابایت دانلود می‌شه. اسم، ظاهر، لحن، صدا و زمان اصلاح جمله‌ها رو می‌تونی خودت انتخاب کنی. اگه تشخیص گفتار مرورگر فعال نبود، از ضبط محلی استفاده کن.

برای تمرین با موسیقی، صدای تب پخش را با اجازه ضبط کن یا فایل خودت را باز کن. دکمهٔ ترجمهٔ ضبط، اول متن انگلیسی را استخراج و بعد آن را به فارسی ترجمه می‌کند. مترجم فارسی جدا از مربی اجرا می‌شود. در صورت بروز خطا، پیش از بستن صفحه فایل ضبط را ذخیره کن.

## Install on iPhone

Open the hosted HTTPS address in Safari. Choose **Share → Add to Home Screen**, turn on **Open as Web App** if offered and tap **Add**. Launch the icon before starting a study session. Private hosting may first ask you to sign in to the hosting account. On a phone, open **Library** for Books, Audio and Films. **More** includes Music Lab, Notebook, lessons and flashcards.

If you have the source directory, run `npm run build` with Node.js 24+ and serve just `dist/` on an HTTPS static host. The manifest, touch icon, standalone display, mobile controls and service worker are included. When the browser supports caching and installation completes, the app can reuse the saved lessons and media offline. Device voices, downloaded models, authentication and browser storage availability vary. The static site keeps progress locally. The home screen app can have separate storage from Safari. Use **Settings → Study backup** to transfer a profile. Server-based accounts require the Node edition.

On iPhone, choose an audio file under **Music Lab → Open audio** or use **Mic** with permission and an external sound source. This app cannot capture playback from another iPhone app in the background. For large model downloads, use Wi-Fi and keep the app open.

## Start

**Personal use.** Open `index.html` in the project directory. To package a single guest-mode file with embedded artwork, run `node standalone.mjs` and open `LingoBeat.html`. This file has no server credentials or database. Media permissions, model loading and local storage can be restricted when opening a local file. For these features, use a recent desktop Chromium browser on localhost or HTTPS.

**Accounts and sync.** Install Node.js 24 LTS or newer. The default SQLite edition needs no package install.

```sh
npm test
npm start
```

Open [localhost:4173](http://localhost:4173). The app only listens on loopback by default. Choose Settings → Sign in or register. A new account can start with the current browser's guest state. Guest data is per origin. To move it from the standalone file, use Settings → Study backup → Export, then Import on the destination before signing up. Import replaces that profile after confirmation. Keep backups private.

## Talking to your tutor

1. Open **AI Tutor** and choose **Set up AI tutor**. Once downloaded, use **Load AI tutor** on return visits. The browser caches the files when possible. iOS can reclaim browser storage.
2. Select **Customize** to design a tutor. Change hair, colours, accessories and facial details. Pick an English voice available on this device and preview its pace. The Personality tab accepts a short role description. Choose corrections after each turn, in Review only, or off. Your study backup includes these preferences.
3. **Start voice chat** plays the last question and listens for a response on compatible browsers. Let the tutor finish before replying. Tap **End voice chat** or leave the page to stop. The microphone inside the text box handles one turn. Browser dictation may send audio to the browser provider.
4. If browser dictation fails, try **Voice options → Local recording**. Record for up to 40 seconds, finish, edit the transcript and send. You can also import a short voice message. Local transcription needs the Whisper tiny English download. Phone keyboard dictation works in the text box too.
5. The default local model generates short English replies from the current topic, your tutor description and recent turns. Common grammar corrections use local rules with Persian explanations. It can miss mistakes, misunderstand the speaker or produce an inaccurate answer. This is not a pronunciation score. Select the Persian control to download the separate local translation model if needed.

The local conversation engine uses [LFM2.5-350M Q4_0](https://huggingface.co/LiquidAI/LFM2.5-350M-GGUF) from Liquid AI. Model files are downloaded directly from the publisher’s repository under its [license](https://huggingface.co/LiquidAI/LFM2.5-350M-GGUF/blob/main/LICENSE). They are not bundled in the source or study backups. The device downloads a versioned WebAssembly runtime from jsDelivr or unpkg. The browser checks the runtime digest before loading it. The bundled JavaScript adapter is built from [wllama 4.1.0](https://github.com/ngxson/wllama) under the [MIT license](WLLAMA-LICENSE.txt). If you import the weights manually, use the exact linked model file from its publisher.

### Optional OpenAI conversations

On the private hosted app, sign in with the owner account and open **AI Tutor → On-device AI → OpenAI**. On a self-hosted Node server, first sign in to a LingoBeat account. Choose the cloud mode explicitly for each visit. It sends your topic, level, tutor name, style, role, the current sentence and up to six context messages, including the selected story when relevant. The app plays the English reply with your selected device voice. The text includes Persian translation and corrections. Speech recognition still uses your selected dictation method.

The hosted adapter in `hosted.mjs` requires a private gateway that supplies a verified user ID and a D1 binding initialized with `usage.sql`. Use a server secret for the key. It shares the task validation and OpenAI integration in `provider.mjs` with the Node edition. It stores two counters, with a ceiling of 40 requests per minute and 500 per UTC day across chat and translation. API billing depends on token usage. If API credit runs out, the last sentence stays in the composer. Choose **Use on-device AI**, load the local model if needed, and send again. No automatic cloud retries. The downloaded standalone app uses local models.

## What to try

- Read ten original bilingual short stories, two per level from A1 through C1. Audio mode uses the device’s English speech synthesis. Change speed, repeat a line, practise speaking, hide translations, save expressions and resume at your last line. Each full-score quiz awards 15 XP once. Discuss opens a new tutor conversation about the story.
- Watch three narrated illustrated shorts (A2, B1 and B2) with timed captions. You can also import your own video and timed UTF-8 SRT or WebVTT subtitles. Imported video stays in the browser. Translating a selected line uses your configured translation mode.
- Games draw five expressions from your current level. Match meanings, complete a sentence or spell a word by ear. Mistakes enter the review queue. The first round in each format each day earns XP.
- Pick A1 through C1 directly or take the eight-question level check. It is an informal starting point. Each of the 20 lessons introduces four phrases with Persian meanings, then uses recognition, listening, word ordering, recall and shadowing. Speech feedback compares words. It cannot evaluate an accent.
- Earn 25 XP for the first completion of each lesson. Card ratings schedule another attempt in ten minutes or a later review in days. Practice history uses local dates. The daily activity goal is adjustable. XP is a personal incentive and is calculated on the client.
- In Music Lab, try the original sample text or add audio you have permission to use. The app can capture a mic or a selected browser tab with shared audio. No screen images are recorded. Stop capture within three minutes or let it end automatically. File limits are 24 MB and ten minutes. Whisper downloads on demand and processes sound in the browser. Review the transcript before translation. Instruments and overlapping vocals can cause omissions or incorrect words. Keep the line count unchanged for timed playback and loops. Fill the gaps uses the supplied words. No song catalog, online lyric retrieval or recovery of missing lyrics.
- In AI Tutor, choose a scenario, speak or type, listen to replies and review corrections. The mic uses browser dictation and sends the recognized sentence. Your browser may use a remote voice service. Use the bookmark or say “save this” to open the note editor. Recent chat and audio stay in memory and disappear at sign-out or refresh.
- Save, edit, dictate or search notes in either language. Bilingual notes automatically join the review deck. Download PDF exports the current search results or all notes when the search is empty. Image-based pages preserve Persian shaping. Use the document icon to print a text version with your browser’s Save as PDF.

## Translate a recording

1. Open Music Lab. Use **Tab audio** with the correct browser tab and enable audio sharing, or use **Mic** or **Open audio**. Try 15–30 seconds of clear vocals first.
2. Stop recording and press Play to check it. Use **Save recording** before leaving the page if you want to keep it. The app does not retain audio between page loads.
3. **Translate recording** runs English speech recognition and then Persian translation. With **Transcribe only**, you can check and edit the words first. Editing the text and pressing Translate reuses that transcript.
4. The default **Local Persian** setting is independent of the tutor. The English speech model needs about 90 MB initially and [M2M100](https://huggingface.co/Xenova/m2m100_418M) adds roughly 640 MB. Browser caches may be unavailable for local files. When possible, run the app on localhost for persistent model caching.

**Troubleshooting.** A silent, invalid or very short recording is reported before loading the models. If local transcription fails, retry the same audio with the smaller model. In compatible desktop Chrome builds, **Use browser speech** offers a separately confirmed fallback. It can send the selected recording to the browser's speech service and may end early when singing stops. If Persian translation fails, edit the preserved transcript and retry. Opening the optional Google Translate link sends only the displayed text to Google after a separate confirmation. The text may appear in browser history. No song is retrieved by name.

## AI options

| Mode | Capability | Requirements |
| --- | --- | --- |
| Guided practice | Nine scripted scenarios, limited grammar checks and course/sample translations. Music Lab uses its own translator for new text | Included offline for known phrases. Extra music models download on first use |
| On-device AI | Local generative conversation with common grammar corrections | Up to 237 MB on first use and a modern browser with WebAssembly SIMD |
| Qwen AI | Alternative conversational model with translation | Select Qwen AI. WebGPU and enough memory for an initial download of several hundred MB on mobile or roughly 1 GB on desktop |
| Server AI | Structured replies and translations via the OpenAI Responses API | Start the server with an API key, sign in and choose Server AI |

The optional Qwen model uses [WebLLM](https://webllm.mlc.ai/) and Qwen2.5 Instruct (0.5B mobile or 1.5B desktop). Client transcription uses [Transformers.js](https://huggingface.co/docs/transformers.js) and [Whisper base English](https://huggingface.co/Xenova/whisper-base.en). On mobile, Whisper tiny English is tried first. External code and model files are requested only on demand. A small model can make mistakes, especially in Persian. The optional server sends only the task text and limited recent conversation to the configured provider, with response storage disabled. No audio files are sent to the LingoBeat server.

For a new Node installation, create an ignored `.env` file if needed and configure `OPENAI_API_KEY` there. Preserve any keys already configured. Restart the process. The default model is `gpt-5.4-mini`. Configure `OPENAI_MODEL` with a compatible structured-output model if needed. API usage is billed separately. Keep the key on the server. The daily cap limits requests. Set a separate budget in your provider account.

## Architecture

The browser is a static client. The Node service exposes JSON routes for register, login, logout, session, state, chat and translate under `/api`. Credentials use salted scrypt. Session tokens are random, hashed in the database, and issued as HTTP-only, same-site cookies with a 14-day lifetime. Writes check the origin. SQLite stores guest-independent signed-in profiles under `data/`. Accounts have versioned study snapshots. On conflicting saves, the client warns and stops overwriting. Export unsaved progress before reloading. A snapshot has a 2 MiB request ceiling.

For shared storage, run `npm install` and configure `DATABASE_URL` for PostgreSQL. All API instances must use the same database, origin and secrets. Quotas and sessions are shared. To try the Docker configuration locally, set a strong URL-safe `DB_PASSWORD` in your private `.env`, then run `docker compose up --build`. Open the same localhost URL. The example runs one app instance and a persistent PostgreSQL volume.

For multiple replicas, expose instances through a TLS load balancer, set `APP_ORIGIN` to the exact HTTPS origin without a trailing slash and remove the fixed Compose host port from the replicas. Use separate database backups, edge throttling and monitoring. The app does not trust forwarded IP headers, so authentication throttling behind a single proxy may be shared. Validate provider costs and network limits before inviting users. This version has no email verification, password reset flow, public leaderboard or production load benchmark.

## Extend the curriculum

`english.js` contains the target language, native script, voice locale, levels, stable unit and card identifiers, translations, dialogue topics and sample. The graded texts, cue times and questions live in `stories.js`. Playback and game logic live in `library.js` and `play.js`. The general session and review logic is in `learning.js`. For Dutch, supply a separate course pack and unique IDs, register it in `courses`, add a selector, and partition the account snapshot by language pair. Replace English-specific normalization, guided checks, prompts and the speech model. Update the server allowlist, validator and tests before enabling the new course. This release ships English → Persian only.

## Verification

`npm test` exercises the course, scheduling, signed-in API against temporary SQLite, optimistic writes, simulated model requests, PDF layout logic, note persistence, scripted conversations, tab capture lifecycle, simulated speech and translation failures, recording recovery, reader and quiz progress, film captions, mobile media ranges, game review queues and all main view renderers in a lightweight test harness. It does not launch a graphical browser, use a physical microphone, call a paid model or run PostgreSQL. Check those integrations in the target environment before a public launch.

The practice design draws on [retrieval practice with foreign-language vocabulary](https://pubmed.ncbi.nlm.nih.gov/18276894/) and [spaced retrieval](https://pubmed.ncbi.nlm.nih.gov/21574747/). Scheduling intervals are product defaults. The original course, illustrations and sample text are included in this repository. Icon credits are in [LUCIDE-LICENSE.txt](LUCIDE-LICENSE.txt).
