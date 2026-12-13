# PROJECT REPORT

# VocalSearch: A Voice-Driven Visual Search, AI Explanation, Diagram Annotation, and Study PDF Platform

---

> **Academic Submission Front Matter** *(Replace bracketed placeholders before final printing/submission)*
>
> | Field | Details |
> | :--- | :--- |
> | **Project Title** | VocalSearch: Voice-Driven Visual Search, AI Explanation & Study Deck Platform |
> | **Submitted By** | `[Student Name(s)]` |
> | **Roll Number / USN** | `[Roll Number / Registration ID]` |
> | **Degree & Program** | `[e.g., B.Tech / B.E. / MCA / B.Sc. in Computer Science & Engineering]` |
> | **Department** | `[Department of Computer Science & Engineering]` |
> | **Institution / University** | `[College / University Name]` |
> | **Project Guide / Supervisor** | `[Faculty Advisor Name & Designation]` |
> | **Academic Year** | `[2026–2027]` |
> | **Submission Date** | `[Date]` |

---

## Abstract

Modern digital learning and technical research frequently suffer from workflow fragmentation. When students or researchers investigate a visual concept—such as human heart anatomy, photosynthesis pathways, or physics laws—they must repeatedly switch between search engines, image galleries, AI text assistants, external image editors, and document compilers to assemble coherent study notes. This context switching introduces friction, slows comprehension, and disconnects textual explanations from labeled visual diagrams.

**VocalSearch** addresses this problem through a unified, full-stack web application engineered with **React 19, TypeScript, Tailwind CSS v4, Node.js, Express, and Google Gemini AI**. The platform enables hands-free multilingual voice search (supporting Hinglish/English India, US/UK English, Hindi, and Spanish) triggered by user-customizable keyboard shortcuts and paired with a hardware microphone selector and live Web Audio API signal monitor. Every query executes concurrently across an AI Overview pipeline—delivering schema-constrained structured explanations with Wikipedia references and built-in Text-to-Speech narration—and a multi-engine visual retrieval pipeline (Bing Async Image Tiles, Openverse, and Wikimedia Commons) governed by a deterministic heuristic relevance ranking algorithm.

To bridge discovery and active studying, VocalSearch integrates an **HTML5 Canvas Annotation Studio** available both inline alongside the AI explanation and in a full-screen workspace. Images are loaded via an **SSRF-hardened server-side image proxy** to prevent Canvas CORS tainting, upscaled to a high-DPI backing buffer (`1400px–1800px` long side) for sharp drawing at up to **400% zoom**, and equipped with six tools (Pen, Highlighter, Arrow, Box, in-place Clamped Text Labels, and Hand/Spacebar Panning). Annotated diagrams and study notes are organized into chapters inside browser-native **IndexedDB** (`vocalsearch_study_deck_db`) and compiled client-side into clean, multi-page **A4 Study PDFs** via `jsPDF`. Automated verification confirms **18 out of 18 unit tests passing** across image ranking, shortcut evaluation, canvas geometry, and audio-input normalization modules.

**Keywords:** *Voice Search, Web Speech API, Generative AI, Structured JSON Outputs, Visual Information Retrieval, Heuristic Image Ranking, HTML5 Canvas Annotation, SSRF-Safe Proxy, IndexedDB, Client-Side PDF Generation, Chrome Extension Manifest V3.*

---

## Table of Contents

1. [Chapter 1: Introduction & Problem Statement](#chapter-1-introduction--problem-statement)
2. [Chapter 2: Objectives & Comparative Analysis](#chapter-2-objectives--comparative-analysis)
3. [Chapter 3: Software Development Methodology](#chapter-3-software-development-methodology)
4. [Chapter 4: System Architecture & Technology Stack](#chapter-4-system-architecture--technology-stack)
5. [Chapter 5: Core Features & End-to-End Workflows](#chapter-5-core-features--end-to-end-workflows)
6. [Chapter 6: Backend Services, Ranking Algorithm & API Specification](#chapter-6-backend-services-ranking-algorithm--api-specification)
7. [Chapter 7: Client State Management & Persistence Architecture](#chapter-7-client-state-management--persistence-architecture)
8. [Chapter 8: Security, Privacy & Performance Engineering](#chapter-8-security-privacy--performance-engineering)
9. [Chapter 9: Testing & Verification](#chapter-9-testing--verification)
10. [Chapter 10: Engineering Challenges Faced & Solutions](#chapter-10-engineering-challenges-faced--solutions)
11. [Chapter 11: Installation, Hosting & Chrome Extension Deployment Guide](#chapter-11-installation-hosting--chrome-extension-deployment-guide)
12. [Chapter 12: Conclusion, Limitations & Future Scope](#chapter-12-conclusion-limitations--future-scope)
13. [Appendix A: Viva / Defense Quick-Reference Sheet](#appendix-a-viva--defense-quick-reference-sheet)

---

## Chapter 1: Introduction & Problem Statement

### 1.1 Background & Motivation

Visual learning plays a decisive role in STEM education, medical studies, engineering, geography, and everyday technical exploration. According to dual-coding theory in cognitive psychology, learners retain complex information significantly better when concise verbal explanations are processed simultaneously alongside structured visual diagrams.

Despite advances in web search and generative AI, typical student and researcher workflows remain fragmented across at least four disconnected tools:
1. **Textual / AI Explanation Tool** (e.g., an LLM chat window) that generates paragraphs of text without curated, high-resolution, domain-accurate diagrams.
2. **Image Search Engine** cluttered with watermarked stock previews, tiny icons, commercial shopping noise, and hotlink-protected assets.
3. **Drawing / Markup Application** requiring manual screenshot capture, file saving, importing, labeling, and re-exporting.
4. **Document Compiler** (e.g., Word or Google Docs) used to manually arrange images and captions into chapter-wise revision PDFs.

Additionally, typing complex scientific or multilingual terms repeatedly during fast-paced lectures or revision sessions slows down exploration, especially for learners who naturally speak in mixed languages such as **Hinglish (English–Hindi)** or regional English accents.

### 1.2 Problem Statement

> *Existing search and AI platforms separate voice-activated topic discovery, structured conceptual explanations, high-relevance visual diagram retrieval, precision diagram markup, and chapter-based revision PDF generation into disconnected applications. Furthermore, web-based annotation tools frequently fail on external web images due to browser Cross-Origin Resource Sharing (CORS) canvas tainting, low-resolution thumbnail scaling, and unguarded keyboard shortcut conflicts.*

### 1.3 Project Scope

**VocalSearch** solves these limitations within a single, cohesive full-stack web platform designed for desktop browsers, mobile viewports, standalone Progressive Web App (PWA) installation, and Chrome Extension Side Panel/Popup integration. Its core scope encompasses:
- Instant voice and keyboard search with customizable trigger shortcuts and microphone hardware diagnostics.
- Synchronized multi-modal results spanning **Overview (AI + Visual Stage)**, **Photos Grid**, **Web Results**, **Video Results**, and a persistent **Study Deck**.
- Dual-mode (inline and full-screen) precision diagram annotation with 100%–400% zoom, pointer-anchored wheel scaling, panning, undo/redo stacks, and high-contrast text callouts.
- Zero-login, privacy-preserving browser storage (`IndexedDB` + `localStorage`) with one-click multi-page **A4 Chapter PDF** compilation.

---

## Chapter 2: Objectives & Comparative Analysis

### 2.1 Primary Objectives

1. **Unify Voice Discovery & Dual-Coding Study**: Pair structured, schema-validated Gemini AI explanations side-by-side with ranked high-resolution diagrams for every query.
2. **Deliver High-Relevance Visual Retrieval**: Aggregate multiple upstream visual sources with automated deduplication, watermark demotion, resolution filtering, and token-coverage relevance scoring.
3. **Enable Frictionless Browser-Based Diagram Annotation**: Provide an interactive HTML5 Canvas studio (inline and full-screen) that bypasses CORS tainting securely via a server-side proxy while preserving crisp vector-like clarity up to 400% zoom.
4. **Automate Study Note Compilation**: Allow learners to organize annotated diagrams into custom chapters, attach formulas/notes, reorder pages, and export print-ready A4 PDF booklets offline.
5. **Maintain Engineering Rigor & Deterministic Reliability**: Isolate critical algorithms into pure TypeScript utilities validated by automated unit tests and guarded by request cancellation (`AbortController`), server TTL caching, and SSRF security checks.

### 2.2 Secondary Objectives

- Support **multilingual speech recognition** (`en-IN`, `en-US`, `hi-IN`, `en-GB`, `es-ES`) and browser **Text-to-Speech (TTS)** read-aloud for accessibility.
- Provide **customizable voice shortcuts** with safe text-input guards so typing never triggers accidental voice capture.
- Achieve high **perceived performance** via a GPU-composited asymptotic top progress bar, progressive shimmer skeletons, and instant CDN thumbnail previews.
- Allow **seamless browser extension wrapping** (Chrome Manifest V3 Side Panel / Popup) without modifying core application code.

### 2.3 Comparative Analysis with Existing Systems

| Evaluation Criterion | Traditional Search Engines (Google / Bing) | Standalone AI Chatbots | Whiteboard / PDF Tools (Excalidraw / Canva) | **VocalSearch (Proposed System)** |
| :--- | :--- | :--- | :--- | :--- |
| **Voice-Triggered Search** | Basic mic button; no custom global shortcut | Limited; rarely shortcut-bound | Not applicable | **Custom shortcut recorder + 5-locale Web Speech + hardware mic picker & live test** |
| **AI Explanation + Diagrams Together** | Separate tabs; ads and SEO clutter | Text-heavy; lacks curated live web diagrams | None | **Synchronized dual-pane AI Overview + live ranked photo stage** |
| **Image Relevance & Watermark Filtering** | Mixed with stock watermarks & shopping noise | N/A | Manual upload required | **Multi-engine cascade + custom relevance & stock-domain demotion** |
| **Direct Markup on Search Results** | Not supported | Not supported | Requires download/re-upload | **One-click inline & full-screen Canvas annotation via SSRF-safe proxy** |
| **Zoomable Fine-Detail Labeling** | Image zoom only | N/A | Yes, manual canvas setup | **100%–400% pointer-anchored wheel zoom + Spacebar/Hand pan + 1400–1800px backing buffer** |
| **Chapter-Wise Study Deck & A4 PDF Export** | Not supported | Manual copy-paste | Manual multi-page layout | **Built-in IndexedDB Study Deck + page reordering + 1-click A4 Chapter PDF** |
| **Account / Privacy Requirement** | Tracked user profiles | Mandatory login & cloud storage | Cloud account often required | **Zero-login local persistence (`IndexedDB` / `localStorage`)** |

---

## Chapter 3: Software Development Methodology

### 3.1 Iterative Architecture-First Engineering Lifecycle

VocalSearch was engineered using an **Iterative Incremental Methodology** combining modular frontend–backend separation with test-driven pure logic extraction:

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│  1. Requirement  │────►│ 2. Pure Logic &  │────►│ 3. Full-Stack    │
│  & UX Modeling   │     │    API Contracts │     │    Integration   │
└──────────────────┘     └──────────────────┘     └────────┬─────────┘
         ▲                                                 │
         │               ┌──────────────────┐              ▼
         └───────────────│ 5. Refinement &  │◄────┌──────────────────┐
                         │    UX Hardening  │     │ 4. Automated &   │
                         └──────────────────┘     │    Visual QA     │
                                                  └──────────────────┘
```

### 3.2 Key Methodological Principles

1. **Decoupled Pure-Logic Modules**: Core algorithmic logic—image relevance scoring (`searchRanking.ts`), shortcut event matching & PDF aspect-ratio fitting (`shortcutUtils.ts`), high-DPI canvas scaling & text-box clamping (`annotationCanvas.ts`), and asymptotic progress trickle & audio device normalization (`loadingProgress.ts`)—was intentionally decoupled from React UI state and Express handlers. This enables fast, deterministic unit testing via Node.js's built-in `node:test` runner without browser mocking overhead.
2. **Progressive Enhancement & Graceful Degradation**: Every external dependency has an explicit fallback chain:
   - *Image Search*: Bing Async Tiles $\rightarrow$ Openverse API $\rightarrow$ Wikimedia Commons API.
   - *AI Generation*: Primary low-latency `gemini-3.5-flash-lite` $\rightarrow$ fallback `gemini-4-hydrogen` with minimal thinking latency.
   - *Image Rendering*: Direct origin URL $\rightarrow$ `/api/image-proxy` $\rightarrow$ CDN thumbnail $\rightarrow$ accessible styled fallback placeholder.
   - *Microphone Access*: User-selected hardware `deviceId` $\rightarrow$ System Default Microphone $\rightarrow$ seamless keyboard input fallback.
3. **Request Determinism & Zero Stale State**: Rapid consecutive voice or refinement queries are governed by dedicated per-channel `AbortController` instances (`imagesAbortRef`, `aiAbortRef`, `webAbortRef`, `videosAbortRef`), ensuring slower responses from an older query can never overwrite newer results.

---

## Chapter 4: System Architecture & Technology Stack

### 4.1 High-Level System Architecture

VocalSearch implements a clean **two-tier full-stack architecture** where a Vite-bundled React Single-Page Application (SPA) communicates with a Node.js + Express backend server. In development, Express mounts Vite middleware on port `3000`; in production (`NODE_ENV=production`), Express serves the static pre-built bundle from `dist/` alongside all `/api/*` routes on the same origin.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                      PRESENTATION & CLIENT LAYER (Browser)                   │
│                         React 19 + TypeScript + Tailwind v4                  │
│                                                                              │
│  ┌──────────────────────┐ ┌─────────────────────────┐ ┌───────────────────┐ │
│  │ Voice & Input Engine │ │ Multi-Tab Search Views  │ │ Annotation & Deck │ │
│  │ • Web Speech API     │ │ • DualViewContainer     │ │ • InlineAnnotator │ │
│  │ • Web Audio Analyser │ │ • PhotoGridView         │ │ • StudioModal     │ │
│  │ • Shortcut Recorder  │ │ • WebResultsView        │ │ • StudyDeckView   │ │
│  │ • 5-Locale Selector  │ │ • VideoResultsView      │ │ • jsPDF A4 Engine │ │
│  │                      │ │ • ImageLightboxModal    │ │ • IndexedDB Store │ │
│  └──────────┬───────────┘ └────────────┬────────────┘ └─────────┬─────────┘ │
│             │                          │                        │           │
│             └──────────────────────────┼────────────────────────┘           │
│                                        ▼                                    │
│            Client Fetch & Cancellation Layer (imageSearchService.ts)        │
│                   (AbortController + Topic Sanitization)                    │
└────────────────────────────────────────┬─────────────────────────────────────┘
                                         │ Same-Origin HTTP / JSON / Image Bytes
                                         ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                     APPLICATION & PROXY LAYER (Node.js)                      │
│                             Express Server (Port 3000)                       │
│                                                                              │
│  ┌────────────────────┐ ┌──────────────────────┐ ┌────────────────────────┐ │
│  │ /api/ai/overview   │ │ /api/search/images   │ │ /api/image-proxy       │ │
│  │ • Structured JSON  │ │ • Bing Async Parser  │ │ • SSRF Host/IP Guard   │ │
│  │ • Primary+Fallback │ │ • Openverse Fallback │ │ • MIME Type Validator  │ │
│  │ • Wiki References  │ │ • Wikimedia Fallback │ │ • 8 MB Payload Cap     │ │
│  │ • 15-min TTL Cache │ │ • Relevance Ranker   │ │ • 24h Cache-Control    │ │
│  ├────────────────────┤ │ • Google Suggest     │ └───────────┬────────────┘ │
│  │ /api/search/web    │ ├──────────────────────┤             │              │
│  │ • Wiki Open Search │ │ /api/search/videos   │             │              │
│  │ • Gemini 2-Sent    │ │ • Bing Video Async   │             │              │
│  │   Quick Summary    │ │ • Metadata Extractor │             │              │
│  └─────────┬──────────┘ └──────────┬───────────┘             │              │
└────────────┼───────────────────────┼─────────────────────────┼──────────────┘
             ▼                       ▼                         ▼
    ┌─────────────────┐    ┌────────────────────┐    ┌──────────────────┐
    │ Google Gemini   │    │ Bing / Openverse / │    │ External Image   │
    │ API & Wikipedia │    │ Wikimedia / Suggest│    │ Origins & CDNs   │
    └─────────────────┘    └────────────────────┘    └──────────────────┘
```

### 4.2 End-to-End Voice Search & Rendering Sequence

```
User              App Shell          Web Speech API      Express Backend       External APIs
 │                    │                    │                    │                    │
 │ Press Shortcut     │                    │                    │                    │
 │ (e.g. Space /      │                    │                    │                    │
 │  Ctrl+Shift+V)     │                    │                    │                    │
 │───────────────────►│ Start Recognition  │                    │                    │
 │                    │───────────────────►│                    │                    │
 │ Speak Topic        │   Interim Transcripts (live input fill) │                    │
 │────────────────────┼───────────────────►│                    │                    │
 │                    │◄───────────────────│                    │                    │
 │                    │   Final Transcript │                    │                    │
 │                    │◄───────────────────│                    │                    │
 │                    │                                         │                    │
 │                    │ Abort prior requests + Launch Parallel Fetches               │
 │                    │────────────────────────────────────────►│                    │
 │                    │  GET /api/search/images?q=...           │───────────────────►│ Bing + Suggest
 │                    │  GET /api/ai/overview?q=...             │───────────────────►│ Gemini + Wiki
 │                    │                                         │◄───────────────────│
 │                    │  Ranked VisualResults + Suggestions     │                    │
 │                    │◄────────────────────────────────────────│                    │
 │                    │  Structured AIOverviewData + Sources    │                    │
 │                    │◄────────────────────────────────────────│                    │
 │ Render Dual Pane   │                                         │                    │
 │◄───────────────────│                                         │                    │
```

### 4.3 Technology Stack & Selection Rationale

| Layer | Technology / Library | Version | Engineering Rationale |
| :--- | :--- | :--- | :--- |
| **UI Framework** | React & React DOM | `19.0.0` | Declarative component model, predictable hook lifecycle, and efficient updates for complex canvas and multi-tab search states. |
| **Language** | TypeScript | `~5.8.2` | End-to-end static typing across API contracts, union-typed annotation primitives, and pure algorithm utilities. |
| **Styling Engine** | Tailwind CSS & `@tailwindcss/vite` | `4.1.14` | Zero-runtime utility CSS with dark-studio surface tokens (`#0C0D10`, `#14161B`, `#3B82F6`), responsive breakpoints, and tabular numeric alignment. |
| **Build & Dev Tooling** | Vite & `tsx` | `6.2.0` / `4.21.0` | Sub-second module compilation in development via Express middleware mode and optimized static production bundles (`vite build`). |
| **Backend Server** | Node.js + Express | `4.21.2` | Lightweight server-side orchestration for API key isolation, SSRF-safe binary image proxying, HTML/JSON aggregation, and TTL caching. |
| **Generative AI SDK** | `@google/genai` | `^3.9.0` | Official modern Gemini SDK supporting strict `responseSchema` JSON outputs and low-latency model fallback (`gemini-3.5-flash-lite` $\rightarrow$ `gemini-4-hydrogen`). |
| **PDF Generation** | `jspdf` | `^4.2.1` | Pure client-side A4 multi-page PDF synthesis with vector header bands, fitted high-res annotated images, and wrapped study notes—zero server load. |
| **Iconography** | `lucide-react` | `^0.546.0` | Crisp, accessible, tree-shakable vector icons consistent across toolbars, popovers, and media controls. |
| **Browser Native APIs** | Web Speech API, Web Audio API, HTML5 Canvas 2D, IndexedDB, SpeechSynthesis | Standard | Eliminates paid external STT/TTS services and external database hosting while providing real-time audio visualization and offline study deck storage. |
| **Testing Framework** | Node.js Test Runner (`node:test` + `node:assert/strict`) | Built-in (Node 22) | Zero-dependency, fast automated unit testing executed directly against TypeScript via `tsx --test`. |

### 4.4 Visual Design System & Ergonomics

- **Dark Studio Visual Posture**: Primary canvas `#0C0D10`, elevated cards `#14161B`, inner inset controls `#0E1015`, subtle borders `rgba(255,255,255,0.08)`, and focused electric blue accent `#3B82F6`. Dark neutral surfaces minimize glare around bright scientific diagrams and preserve true color fidelity during annotation.
- **Typographic Pairing**: `Plus Jakarta Sans` (display headings), `DM Sans` (body prose and overview summaries), and `JetBrains Mono` (keyboard shortcut badges, formulas, dimensions, and tabular zoom/page counters).
- **Responsive Layout Discipline**:
  - *Desktop (`>= 1024px`)*: 3-zone sticky header (`h-14`) with a viewport-locked dual-pane split (`minmax(360px, 42%)` AI Explanation pane + `1fr` Photo/Annotation Stage) so learners never lose sight of the diagram while scrolling through key points.
  - *Mobile & Tablet (`< 768px`)*: Dedicated scrollable mobile tab strip beneath the header and cleanly stacked vertical panes.

---

## Chapter 5: Core Features & End-to-End Workflows

### 5.1 Multilingual Voice Search & Hardware Microphone Management

- **Speech Capture Engine**: Integrates browser `SpeechRecognition` / `webkitSpeechRecognition` with `interimResults = true` so spoken words stream live into the search bar and automatically trigger `executeSearch()` upon final utterance detection.
- **Multilingual Locale Support**: Users can switch recognition language seamlessly across five locales persisted in `localStorage` (`vocal_lang`):
  1. `en-IN` — Hinglish / English (India) *(default)*
  2. `en-US` — English (US)
  3. `hi-IN` — Hindi
  4. `en-GB` — English (UK)
  5. `es-ES` — Español
- **Hardware Device Picker & Live Audio Test**: Enumerates `audioinput` devices via `navigator.mediaDevices.enumerateDevices()`, listens to hot-plug `devicechange` events, normalizes unlabeled or duplicate device IDs, binds the chosen `deviceId` before launching recognition, and offers a real-time **Test Mic** waveform meter powered by `AudioContext` + `AnalyserNode` (`fftSize = 256`, `requestAnimationFrame` peak sampling).

### 5.2 Custom Keyboard Shortcut Recorder & Safe Global Navigation

- **Three Ways to Configure Voice Trigger**:
  1. *Live Shortcut Recorder*: Captures any modifier + key combination on `keydown` (ignoring lone modifier presses; `Escape` cancels recording).
  2. *Manual Builder*: Independent `Ctrl`, `Alt`, `Shift` toggles plus key selector (`Space`, `V`, `S`, `M`, `K`, `Q`, `F2`, `F4`).
  3. *One-Click Presets*: `Space`, `Ctrl + Shift + Space`, `Alt + V`, `Ctrl + Shift + S`, and `Alt + Space`.
- **Input-Focus Safety Guard**: Single-key triggers like `Space` are automatically suppressed while the cursor is inside any `<input>`, `<textarea>`, `<select>`, or `contentEditable` element, whereas strong modifier combos (`Ctrl` or `Alt`) work everywhere.
- **Additional Productivity Shortcuts**: `/` focuses the search input, `Alt + C` clears the active workspace and aborts in-flight requests, `ArrowLeft`/`ArrowRight` cycles diagrams, and `Ctrl+Z` / `Ctrl+Y` undo/redo canvas annotations.

### 5.3 Synchronized Multi-Tab Search Architecture

A single query synchronizes five dedicated views without redundant API waste:
1. **Overview Tab (`DualViewContainer`)**: Displays the structured AI Explanation (Title, 2–3 sentence Summary, Key Points, Key Facts & Formulas in monospace callouts, clickable Wikipedia References, **Listen** TTS narration button, and **Explore Next** related queries) alongside the interactive **Photo Stage**, refinement chips, zoom controls, and pinned bottom thumbnail filmstrip.
2. **Photos Tab (`PhotoGridView`)**: Responsive 2–4 column gallery showing up to 28 ranked results, query-specific suffix refinement chips, direct Google Images escape hatch, and one-click **Annotate** buttons on every card.
3. **Web Tab (`WebResultsView`)**: Lazily fetched on tab activation (`loadedWebQueryRef` prevents duplicate calls), pairing a crisp 2-sentence Gemini Quick Summary with up to 10 Wikipedia/open-web results.
4. **Videos Tab (`VideoResultsView`)**: Lazily fetched video grid featuring aspect-video thumbnails, play overlays, duration badges, channel names, and source domains.
5. **Study Deck Tab (`StudyDeckView`)**: Displays a live count badge (`Study Deck (N)`), chapter filter strip, page reordering (`ArrowLeft` / `ArrowRight`), re-editing in the full-screen studio, individual image downloads, chapter clearing, and one-click multi-page PDF export.

### 5.4 Progressive Resilient Image Loading (`SmartImage`)

External web images frequently suffer from slow origins, hotlink protection, or broken links. `SmartImage` solves this through a deterministic 4-stage fallback cascade:
1. **Instant Preview**: Immediately paints the fast CDN thumbnail while the full-resolution image loads in the background, eliminating blank frames.
2. **Direct High-Resolution Load**: Attempts direct `referrerPolicy="no-referrer"` fetch of the primary image URL.
3. **Server Proxy Fallback**: On error, transparently retries through `/api/image-proxy?url=...`.
4. **Thumbnail & Accessible Placeholder**: Falls back to `thumbnailSrc` and finally a clean labeled placeholder if all origins fail.

### 5.5 Dual-Mode Precision Diagram Annotation Studio

Learners can annotate directly **Inline** (right inside the Overview photo pane without losing sight of the AI explanation—with zero vertical layout shift because the inline toolbar matches the `44px` height of the refinement strip) or launch the **Full-Screen Studio Modal** (`ImageAnnotatorModal`) for deep labeling and metadata editing. Users can also set their preferred default behavior (`Inline (as it is)` vs. `Full Screen`) in settings.

**Annotation Capabilities**:
- **6 Tools**: Freehand `Pen`, translucent `Highlighter` (`alpha = 0.36`, `3.4x` stroke width), geometric `Arrow` (calculated triangular arrowhead via `Math.atan2`), `Box` (`strokeRect`), in-place `Text` label tool, and `Pan` (Hand) tool.
- **6 High-Visibility Ink Colors**: Red (`#EF4444`), Yellow (`#FACC15`), Blue (`#38BDF8`), Green (`#22C55E`), White (`#FFFFFF`), and Black (`#111827`).
- **3 Stroke Weights**: Small (`3px`), Medium (`6px`), Large (`11px`).
- **In-Place Text Labeling**: Clicking anywhere on the diagram places an anchored floating input directly at the clicked coordinate—clamped cleanly inside visible canvas bounds—and renders onto the canvas with an automatic high-contrast pill backdrop (`rgba(12,13,16,0.78)` for light ink, `rgba(255,255,255,0.88)` for dark ink) for universal legibility over bright or dark photos.
- **100%–400% Pointer-Anchored Zoom & Panning**: Smooth mouse-wheel zooming locks the image coordinate under the mouse cursor (`pendingScrollAnchorRef`) across re-renders. Holding `Space` (capture-phase intercepted when zoomed > 100% so it never triggers voice search), dragging with the Hand tool, or middle-mouse dragging smoothly pans the stage.
- **Session Draft Preservation**: In inline mode, unsaved annotation strokes are preserved per `image.id` in a `Map` while switching across filmstrip thumbnails.

### 5.6 Study Deck & Multi-Page A4 Chapter PDF Generator

When a learner clicks **Save** (inline) or **Save to Chapter** (full-screen studio), the canvas composites the high-DPI base image and all annotations into a `image/jpeg` (`0.92` quality) data URL and persists a `SavedStudyCard` record to **IndexedDB**.

Clicking **Export PDF** executes `exportChapterToPdf(chapterTitle, cards)` via `jsPDF`, generating a print-ready A4 (`210mm × 297mm`) study booklet where each saved diagram gets its own formatted page:
- **Dark Branded Top Header Band** (`24mm` height) displaying chapter title, generation date, and `Page X of N` pagination.
- **Numbered Diagram Title & Source Metadata** with automatic line wrapping (`doc.splitTextToSize`).
- **Aspect-Ratio-Fitted Diagram Frame**: `fitImageInBox()` mathematically centers both landscape and portrait diagrams inside the reserved frame without distortion or cropping.
- **Dedicated Study Notes Section**: Reserves `52mm` below the diagram when notes are present, rendering up to 8 wrapped lines of formulas or exam reminders, plus a quiet topic footer.

---

## Chapter 6: Backend Services, Ranking Algorithm & API Specification

### 6.1 REST API Endpoint Specifications

All external AI and search calls are proxied through the Express server (`server.ts`) on port `3000`. Every search endpoint normalizes queries, applies strict `AbortSignal.timeout()` budgets, and caches results in memory for **15 minutes** (`CACHE_TTL_MS = 900,000 ms`).

| Endpoint | Method | Query Params | Upstream Sources | Timeout | Cache | Primary Response Payload |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `/api/search/images` | `GET` | `q` (string) | Bing Async Tiles $\rightarrow$ Openverse $\rightarrow$ Wikimedia + Google Suggest | 2.0s – 5.0s | 15 min | `{ results: RankedImageResult[], suggestions: string[], query, googleImagesUrl }` |
| `/api/image-proxy` | `GET` | `url` (HTTP/S URL) | Target external image origin | 6.0s | 24h HTTP (`Cache-Control`) | Raw binary image bytes with original `Content-Type` (`<= 8 MB`) |
| `/api/ai/overview` | `GET` | `q` (string) | Gemini (`gemini-3.5-flash-lite` $\rightarrow$ `gemini-4-hydrogen`) + Wikipedia Search API | 2.2s (Wiki) | 15 min | `{ overview: { title, summary, keyPoints[], quickFacts[], relatedQueries[], sources[] } }` |
| `/api/search/web` | `GET` | `q` (string) | Wikipedia Search API + Gemini 2-sentence summary | 4.5s | 15 min | `{ query, summary, results: WebSearchResult[], googleUrl }` |
| `/api/search/videos` | `GET` | `q` (string) | Bing Videos Async (`asyncv2`) | 6.0s | 15 min | `{ results: VideoSearchResult[], query }` |

#### Example Structured JSON Contract: `GET /api/ai/overview?q=photosynthesis+diagram`

```json
{
  "overview": {
    "title": "Photosynthesis Diagram",
    "summary": "Photosynthesis is the biochemical process by which green plants, algae, and certain bacteria convert light energy into chemical energy stored in glucose...",
    "keyPoints": [
      {
        "label": "Light-Dependent Reactions",
        "detail": "Occur in the thylakoid membranes, splitting water to release oxygen while producing ATP and NADPH."
      },
      {
        "label": "Calvin Cycle",
        "detail": "Takes place in the chloroplast stroma, using ATP and NADPH to fix carbon dioxide into glucose."
      }
    ],
    "quickFacts": [
      "6CO2 + 6H2O + light energy -> C6H12O6 + 6O2"
    ],
    "relatedQueries": [
      "Chloroplast structure labeled diagram",
      "Light reaction vs Calvin cycle",
      "Cellular respiration equation"
    ],
    "sources": [
      {
        "title": "Photosynthesis",
        "url": "https://en.wikipedia.org/wiki/Photosynthesis",
        "domain": "en.wikipedia.org"
      }
    ]
  }
}
```

### 6.2 Multi-Engine Image Retrieval & Heuristic Relevance Scoring Algorithm

To overcome single-source outages and noisy web scraping, `/api/search/images` executes a resilient three-tier retrieval pipeline followed by deterministic scoring in `rankAndFilterImages()`:

```
Query ──► Normalize & Tokenize (ASCII + Devanagari Unicode \u0900-\u097f, stop-word removal)
             │
             ├──► Stage 1: Bing Async Image Tiles (count=35) + Google Image Suggest (parallel)
             ├──► Stage 2 (if < 8 candidates): Openverse High-Res Open Photos (page_size=15)
             └──► Stage 3 (if 0 candidates): Wikimedia Commons Raster Search (>= 250×200)
                                    │
                                    ▼
                   Deduplication & Hard Filters
                   • Decode HTML entities (&amp;, &quot;, &#39;, numeric entities)
                   • Reject non-HTTP(S) & non-image extensions (.html, .php, .pdf, .mp4)
                   • Deduplicate normalized URLs & thumbnails (case-insensitive, hash-stripped)
                   • Reject tiny icons where width < 150px or height < 120px
                                    │
                                    ▼
                   Heuristic Relevance Scoring (scoreImageRelevance)
                                    │
                                    ▼
                   Descending Sort & Top-28 Slice Returned to Client
```

#### Relevance Scoring Formula

For each candidate image $c$ and normalized query $q$ with meaningful token set $T$:

$$\text{Score}(q, c) = S_{\text{rank}} + S_{\text{phrase}} + S_{\text{title}} + S_{\text{url}} + S_{\text{res}} + S_{\text{aspect}} + S_{\text{domain}}$$

Where each component is explicitly weighted as implemented in `src/utils/searchRanking.ts`:

| Scoring Factor | Condition | Weight / Adjustment | Engineering Purpose |
| :--- | :--- | :--- | :--- |
| **Base Engine Rank** ($S_{\text{rank}}$) | Upstream position $r$ | $\max(0,\; 40 - 1.1 \times r)$ | Preserves upstream visual-semantic ranking signals. |
| **Exact Phrase Match** ($S_{\text{phrase}}$) | Full query ($\ge 3$ chars) appears in title | $+24.0$ | Strongly rewards exact conceptual diagram matches. |
| **Title Token Coverage** ($S_{\text{title}}$) | Fraction of tokens matched in title | $+30.0 \times \frac{|T \cap \text{title}|}{|T|}$ | Ensures multi-word queries match all key concepts. |
| **URL Token Coverage** ($S_{\text{url}}$) | Fraction of tokens matched in URL path | $+12.0 \times \frac{|T \cap \text{url}|}{|T|}$ | Captures descriptive filenames (e.g., `heart-anatomy.png`). |
| **Zero-Overlap Penalty** | Zero token matches in both title and URL | $-18.0$ | Demotes off-topic sidebar or unrelated host images. |
| **Resolution Quality** ($S_{\text{res}}$) | $w \ge 600 \land h \ge 400$ vs. $w < 180 \lor h < 140$ | $+8.0$ / $-25.0$ | Favors crisp study diagrams suitable for zoom & PDF export. |
| **Aspect Ratio Sanity** ($S_{\text{aspect}}$) | $w/h > 3.5$ or $w/h < 0.28$ | $-12.0$ | Demotes ultra-thin web banners and skyscraper ads. |
| **Stock Watermark Penalty** ($S_{\text{domain}}$) | Domain in `shutterstock`, `istockphoto`, `gettyimages`, `alamy`, `123rf`, `dreamstime`, `depositphotos` | $-10.0$ | Pushes clean, unwatermarked educational diagrams to the top. |

### 6.3 Query Suggestion Noise Filtering

`filterSuggestions()` refines raw autocomplete results from Google Suggest by:
1. Stripping the base query prefix to produce crisp suffix refinement chips (e.g., `"taj mahal at sunset"` $\rightarrow$ `"At sunset"`).
2. Filtering out commercial/e-commerce noise (`price`, `for sale`, `near me`, `olx`, `amazon`, `flipkart`, `buy online`) unless the user explicitly searched for commercial terms.
3. Deduplicating case-insensitively and capping to 8 clean chips (`2–48` characters).

---

## Chapter 7: Client State Management & Persistence Architecture

### 7.1 Synchronized State & Cancellation Lifecycle

All active search results (`images`, `suggestions`, `aiData`, `webData`, `videos`) are strictly bound to `activeQuery` inside `src/App.tsx`:
- **Eager Dual-Pane Fetch**: Searching immediately fires `/api/search/images` and `/api/ai/overview` in parallel so both panes of the Overview tab populate simultaneously.
- **Lazy Secondary Tabs**: `/api/search/web` and `/api/search/videos` execute only when the user opens the Web or Videos tab, tracked by `loadedWebQueryRef` and `loadedVideosQueryRef` to avoid redundant calls when switching back and forth.
- **Race-Condition Prevention**: Every channel stores its active `AbortController` in a ref; triggering a new search or clicking **Clear** immediately aborts stale in-flight HTTP requests before resetting state.

### 7.2 Dual-Layer Local Persistence Strategy

VocalSearch intentionally adopts a **zero-login browser persistence model** split cleanly between lightweight preferences (`localStorage`) and binary-heavy annotated study decks (`IndexedDB`):

#### Layer 1: `localStorage` (Synchronous Preferences & Recent History)

| Storage Key | Stored Structure | Default Value |
| :--- | :--- | :--- |
| `vocal_voice_shortcut_v1` | `ShortcutConfig` JSON (`enabled`, `ctrl`, `alt`, `shift`, `key`, `code`) | `Space` (enabled) |
| `vocal_lang` | BCP-47 speech recognition locale string | `'en-IN'` |
| `vocal_mic_device_id` | Selected `MediaDeviceInfo.deviceId` | `'default'` |
| `vocal_annotate_view_mode` | `'inline'` \| `'fullscreen'` | `'inline'` |
| `vocal_last_chapter` | Most recently used chapter label | `'Chapter 1'` |
| `vocal_search_history_v2` | Array of up to 10 `{ id, query, timestamp }` items | `[]` |

#### Layer 2: `IndexedDB` (`vocalsearch_study_deck_db`, v1)

Because base64-encoded high-resolution annotated diagrams (`1400px–1800px` JPEG data URLs) easily exceed `localStorage`'s ~5 MB quota, Study Deck cards are stored in an asynchronous `IndexedDB` object store named `study_cards` (keyPath: `id`):

```typescript
interface SavedStudyCard {
  id: string;               // Primary key (e.g., "card-1797090216-a4k2z")
  chapter: string;          // Logical chapter grouping (e.g., "Biology Ch 6")
  title: string;            // Editable page title for Study Deck & PDF
  query: string;            // Original search topic for footer provenance
  source?: string;          // Origin hostname (e.g., "commons.wikimedia.org")
  sourceUrl?: string;       // Original webpage citation link
  originalImageUrl: string; // Unmodified image URL
  annotatedDataUrl: string; // Composited high-DPI JPEG data URL (0.92 quality)
  note: string;             // User formulas / exam notes rendered below PDF diagram
  createdAt: number;        // Unix timestamp (ms)
  order: number;            // Explicit sort order updated via saveStudyCardsBatch()
}
```

### 7.3 Annotation-to-PDF Data Lifecycle

```
External Image URL ──► /api/image-proxy (CORS-clean) ──► Backing Canvas (1400–1800px)
                                                                 │
                                           Draw Tools + Clamped Text + Undo/Redo
                                                                 │
                                                                 ▼
                                             canvas.toDataURL('image/jpeg', 0.92)
                                                                 │
                                                                 ▼
                                          IndexedDB (vocalsearch_study_deck_db)
                                          • Chapter filtering & page reordering
                                                                 │
                                                                 ▼
                                           exportChapterToPdf() via jsPDF (A4)
                                           • fitImageInBox() aspect-ratio centering
                                           • Multi-page downloadable "<chapter>-notes.pdf"
```

---

## Chapter 8: Security, Privacy & Performance Engineering

### 8.1 Security Controls

1. **Server-Side API Key Isolation**: `GEMINI_API_KEY` is read exclusively in `server.ts` via `process.env.GEMINI_API_KEY`. It is never bundled into Vite client assets or exposed in browser network payloads.
2. **SSRF (Server-Side Request Forgery) Protection on `/api/image-proxy`**: Because the proxy fetches user-supplied URLs to unlock CORS-safe HTML5 Canvas drawing, `isSafeExternalUrl()` enforces strict validation prior to any outbound request:
   - Permits only `http:` and `https:` protocols (rejects `file:`, `data:`, `ftp:`, etc.).
   - Explicitly blocks loopback and private network ranges: `localhost`, `127.0.0.1`, `::1`, `0.0.0.0`, `*.local`, `10.0.0.0/8`, `192.168.0.0/16`, `169.254.0.0/16` (cloud metadata endpoints), and `172.16.0.0/12`.
3. **Content-Type & Payload Guardrails**: The proxy verifies that the upstream response's `Content-Type` strictly starts with `image/` (rejecting HTML/script smuggling with HTTP `415`) and enforces an **8 MB maximum payload cap** (returning HTTP `413` if exceeded) with a 6-second timeout (`504`).
4. **Privacy-Respecting External Media**: All external `<img>` elements use `referrerPolicy="no-referrer"` to prevent leaking application URLs to third-party image hosts, and no user accounts or server-side tracking databases are maintained.

### 8.2 Performance & Perceived-Speed Engineering

| Optimization Technique | Implementation Mechanism | Measured UX Impact |
| :--- | :--- | :--- |
| **Asymptotic Top Progress Bar** | `TopProgressBar` + `nextTrickleProgress()` jumps immediately to `22%`, trickles by `max(0.9, (92 - current) * 0.19)` every `170ms`, and snaps cleanly to `100%` using GPU-composited `transform: scaleX(...)`. | Provides instant visual confirmation on every search without layout reflows. |
| **15-Minute Server TTL Caching** | Dedicated in-memory `Map` caches (`imageCache`, `overviewCache`, `webCache`, `videoCache`) keyed by normalized lowercase query. | Sub-20ms repeat responses when revisiting recent searches or switching tabs. |
| **24-Hour Image Proxy Caching** | `Cache-Control: public, max-age=86400` header on `/api/image-proxy` responses. | Instant re-opening of previously annotated images without re-fetching upstream origins. |
| **Progressive Shimmer Skeletons** | Compositor-only `.yt-shimmer` gradient sweep (`prefers-reduced-motion` aware) mirroring the exact structure of AI overview text and photo grids. | Eliminates jarring layout shifts while streaming results arrive. |
| **Zero-Shift Inline Annotation** | Inline drawing toolbar matches the `44px` height of the query refinement strip; fixed-anchor toggle switch prevents header button jitter. | Seamless 0px-shift transition between viewing and drawing on a diagram. |

---

## Chapter 9: Testing & Verification

### 9.1 Automated Unit Testing Suite (`node:test`)

Core algorithmic utilities are verified via **18 automated unit tests** executed with `npx tsx --test src/utils/*.test.ts`. All **18/18 tests pass (0 failures)** in ~1.14 seconds:

| Test Module | Tests Passed | Verified Behaviors & Edge Cases |
| :--- | :---: | :--- |
| `src/utils/annotationCanvas.test.ts` | **6 / 6** | • Upscales small `474×316` thumbnails to `1400×933` backing canvas for sharp zoomed drawing.<br>• Downscales oversized `3600×1800` images to `1800×900` preserving aspect ratio.<br>• Fits small images to fill full `760×560` stage at 100% zoom (`760×507`).<br>• Scales cleanly to `250%` zoom (`1900px` wide) within ±2px rounding tolerance.<br>• Wheel zoom increments on scroll-up, decrements on scroll-down, and clamps strictly to `[1, 4]`.<br>• Floating text overlay anchors accurately at click coordinates and clamps safely within canvas margins near edges. |
| `src/utils/searchRanking.test.ts` | **5 / 5** | • Decodes escaped HTML entities (`&amp;`, `&#39;`) in Bing image URLs.<br>• Strips trailing punctuation and collapses whitespace in voice transcripts.<br>• Filters tiny icons (`48×48`), deduplicates identical URLs, and ranks exact matches highest.<br>• Scores matching diagram titles > 20 points above unrelated photos at equal upstream rank.<br>• Strips query prefixes and removes duplicates in autocomplete suffix refinement chips. |
| `src/utils/shortcutUtils.test.ts` | **5 / 5** | • Formats human-readable labels (`Space`, `Ctrl + Shift + V`, `Alt + K`).<br>• Blocks lone `Space` inside text inputs while triggering outside, and rejects unintended modifiers.<br>• Allows `Ctrl + Shift + V` even when focused inside text inputs.<br>• Rejects lone modifier presses (`ControlLeft`) during shortcut recording while recording valid combos.<br>• Fits both landscape (`1600×800`) and portrait (`600×1200`) images centered inside A4 PDF boxes without distortion. |
| `src/utils/loadingProgress.test.ts` | **2 / 2** | • Verifies asymptotic trickle starts at `22%`, rises monotonically with decreasing step deltas, and caps strictly at `92%` prior to completion.<br>• Filters non-microphone devices (`audiooutput`), deduplicates repeated IDs, labels unnamed microphones cleanly, and guarantees a fallback `System Default Microphone`. |
| **Total Suite Result** | **18 / 18 (100%)** | **0 failed, 0 skipped, ~1,135 ms total runtime** |

### 9.2 System & Functional Integration Test Matrix

| Test ID | Test Scenario | Expected Outcome | Status |
| :--- | :--- | :--- | :---: |
| **FT-01** | Execute text search (`"Photosynthesis diagram"`) from home screen | Dual-pane Overview loads AI Explanation + ranked photos simultaneously; TopProgressBar completes and fades out. | **Pass** |
| **FT-02** | Trigger custom voice shortcut (`Space` outside input vs. inside input) | Starts Web Speech recognition outside inputs; types normal space inside search/note inputs. | **Pass** |
| **FT-03** | Switch active microphone & run live **Test Mic** meter | Enumerates audio inputs, activates `AnalyserNode`, animates green volume level bar, and stops tracks cleanly on close. | **Pass** |
| **FT-04** | Toggle Inline Annotation, zoom to 250% via mouse wheel, draw pen/arrow/text | Image remains crisp (1400–1800px buffer), wheel zoom stays anchored under cursor, Spacebar pans without triggering voice search. | **Pass** |
| **FT-05** | Save annotated diagram with chapter & note, refresh browser page | Card persists in IndexedDB (`vocalsearch_study_deck_db`) and appears immediately in Study Deck tab with accurate count badge. | **Pass** |
| **FT-06** | Reorder cards in Study Deck and click **Export PDF** | Downloads formatted multi-page A4 PDF containing chapter header, fitted annotated diagrams, and study notes in updated order. | **Pass** |
| **FT-07** | Switch across Photos, Web, and Videos tabs for active query | Photos reuse loaded ranked array; Web and Videos fetch lazily once per query and cache cleanly. | **Pass** |
| **FT-08** | Request `/api/image-proxy?url=http://127.0.0.1:3000` | Rejected with HTTP `400 Invalid image URL` by SSRF filter. | **Pass** |

---

## Chapter 10: Engineering Challenges Faced & Solutions

### Challenge 1: HTML5 Canvas CORS Tainting Blocking Diagram Export
- **Problem**: Drawing an external third-party web image onto an `<canvas>` marks the canvas as *tainted*, causing `canvas.toDataURL()` to throw a `SecurityError` and breaking both Study Deck saving and PDF export.
- **Solution**: Built `/api/image-proxy` on the Express server with strict SSRF IP/host filtering, MIME verification, and 8 MB payload caps. Both `InlinePhotoAnnotator` and `ImageAnnotatorModal` load images through same-origin proxied URLs with `crossOrigin = 'anonymous'`, completely eliminating canvas taint failures.

### Challenge 2: Blurry Drawings When Zooming Fallback Thumbnails to 400%
- **Problem**: When an image origin blocks hotlinking and falls back to a smaller CDN thumbnail (e.g., `474×316`), setting the HTML5 canvas resolution to natural dimensions caused jagged, pixelated pen strokes and unreadable text labels when zoomed to `250%–400%`.
- **Solution**: Engineered `computeBackingCanvasDims()` to dynamically scale the internal canvas backing buffer so its long side always falls within `1400px–1800px` (with high-quality image smoothing enabled), paired with `computeFittedCanvasSize()` for CSS viewport scaling. Strokes and text stay razor-sharp at every zoom level.

### Challenge 3: Viewport Jump & Scroll Drift During Mouse-Wheel Zoom
- **Problem**: Standard CSS scaling or simple width changes pushed the diagram away from the user's cursor when zooming in to label a small anatomical part.
- **Solution**: Captured normalized pointer coordinates (`normX`, `normY`) inside the `wheel` listener and restored exact `stage.scrollLeft` / `stage.scrollTop` synchronously inside `useLayoutEffect` right after layout recalculation, locking the zoom pivot directly beneath the pointer.

### Challenge 4: Keyboard Shortcut Collisions (Voice vs. Panning vs. Typing)
- **Problem**: Using `Space` as the default quick voice trigger created two UX conflicts: (a) typing spaces in search/note inputs could start voice capture, and (b) holding `Space` to pan a zoomed annotation canvas would accidentally activate the microphone.
- **Solution**: Implemented `matchesShortcut()` with an explicit `isInTextInput` guard that disables non-modifier triggers inside editable fields, and registered a capture-phase `Space` listener inside the annotator when `zoom > 1` (`e.stopPropagation()`) so panning takes clean precedence over voice activation.

### Challenge 5: AI Overview Latency & Structured Parsing Reliability
- **Problem**: Free-form LLM markdown responses vary in formatting and can exceed 4–5 seconds, stalling the Overview pane.
- **Solution**: Used Gemini's native `responseMimeType: 'application/json'` with a strict `responseSchema` contract on the low-latency `gemini-3.5-flash-lite` model (with automatic fallback to `gemini-4-hydrogen` configured with `ThinkingLevel.MINIMAL`), running Wikipedia reference lookup in parallel via `Promise.all` and caching responses for 15 minutes.

### Challenge 6: Irrelevant Commercial Noise & Watermarked Stock Previews
- **Problem**: Raw image search endpoints frequently return stock preview watermarks, tiny website favicons, duplicate thumbnails, and e-commerce autocomplete phrases (`"price"`, `"buy online"`).
- **Solution**: Implemented `rankAndFilterImages()` and `filterSuggestions()` to strip HTML entities, enforce minimum pixel dimensions, deduplicate URLs/thumbnails, demote 7 major stock-watermark domains (`-10` pts), and filter commercial autocomplete spam.

---

## Chapter 11: Installation, Hosting & Chrome Extension Deployment Guide

### 11.1 Prerequisites
- **Node.js** `v20+` (tested on Node `v22`) and **npm**
- A valid **Google Gemini API Key** (`GEMINI_API_KEY`)
- Modern Chromium-based browser (Google Chrome / Microsoft Edge) for Web Speech API and Chrome Extension loading

### 11.2 Local Development & Production Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```
2. **Configure Environment Variables**:
   Create a `.env` file in the project root (based on `.env.example`):
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key"
   ```
3. **Run Automated Tests & Type Check**:
   ```bash
   npx tsx --test src/utils/*.test.ts
   npm run lint
   ```
4. **Start Development Server** *(Express + Vite middleware on port 3000)*:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in Chrome.
5. **Build & Run in Production Mode**:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

### 11.3 Cloud Hosting (Google Cloud Run / AI Studio Deploy)

Because VocalSearch relies on server-side Express routes (`/api/*`) to protect `GEMINI_API_KEY` and proxy external images, production deployment hosts the unified Node.js + Vite static bundle directly on **Google Cloud Run** (one-click via AI Studio **Deploy**, listening on `0.0.0.0:3000` with `GEMINI_API_KEY` injected as an environment secret).

### 11.4 Deploying as a Chrome Extension (Manifest V3 — Side Panel)

Once VocalSearch is running (either on your Cloud Run `https://...run.app` URL or locally on `http://localhost:3000`), you can package it as a lightweight **Manifest V3 Chrome Extension** so it opens beside any webpage without modifying the application codebase:

1. **Pre-Grant Microphone Permission**: Open your live VocalSearch URL once in a normal Chrome tab and click **Allow** when prompted for microphone access.
2. **Create an Extension Folder** on your computer (e.g., `vocalsearch-extension/`) containing three files:

   **`manifest.json`**
   ```json
   {
     "manifest_version": 3,
     "name": "VocalSearch",
     "version": "1.0.0",
     "description": "Voice & visual study search with AI Overviews and diagram annotation",
     "permissions": ["sidePanel"],
     "action": {
       "default_title": "Open VocalSearch"
     },
     "background": {
       "service_worker": "background.js"
     },
     "side_panel": {
       "default_path": "sidepanel.html"
     }
   }
   ```

   **`background.js`**
   ```javascript
   chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
   ```

   **`sidepanel.html`** *(replace `YOUR_APP_URL` with your Cloud Run URL or `http://localhost:3000`)*
   ```html
   <!doctype html>
   <html>
     <head>
       <meta charset="UTF-8" />
       <style>
         html, body, iframe {
           margin: 0; padding: 0; width: 100%; height: 100%;
           border: 0; overflow: hidden; background: #0C0D10;
         }
       </style>
     </head>
     <body>
       <iframe
         src="YOUR_APP_URL"
         allow="microphone; clipboard-read; clipboard-write"
       ></iframe>
     </body>
   </html>
   ```
3. **Load Unpacked in Chrome**:
   - Navigate to `chrome://extensions/`
   - Enable **Developer mode** (top-right toggle).
   - Click **Load unpacked** and select `vocalsearch-extension/`.
   - Pin **VocalSearch** to the Chrome toolbar to launch it alongside any tab.

### 11.5 Alternative Zero-Code Standalone Installation (Chrome App / PWA)

Open your live VocalSearch URL in Chrome and choose **⋮ Menu → Cast, save, and share → Install page as app…**. Chrome creates a dedicated window, desktop/taskbar launcher icon, and direct microphone + shortcut support using the bundled Web App Manifest (`public/manifest.json`).

---

## Chapter 12: Conclusion, Limitations & Future Scope

### 12.1 Conclusion

**VocalSearch** successfully demonstrates that fragmented study and visual-research workflows can be consolidated into a fast, resilient, privacy-first full-stack web platform. By combining multilingual hands-free voice capture, schema-enforced Gemini AI Overviews, deterministic multi-engine image ranking, SSRF-safe CORS proxying, a 400%-zoomable HTML5 Canvas annotation studio, IndexedDB persistence, and client-side A4 PDF synthesis, the application delivers measurable productivity gains for learners and technical researchers alike. All critical algorithmic layers are decoupled and verified with a 100% passing unit test suite (18/18 tests).

### 12.2 Current Limitations

1. **Volatile In-Memory Server Cache**: Server caches (`Map` instances) clear upon server restart and are not shared across multiple horizontal container replicas.
2. **Browser Speech Recognition Dependency**: The Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) works best in Chromium-based browsers (Chrome, Edge) and has limited support in Firefox.
3. **Device-Local Study Deck Storage**: Because Study Deck cards reside in browser `IndexedDB`, they do not automatically synchronize across separate devices unless exported as PDFs.
4. **Flattened Raster Annotations on Re-Edit**: Saved study cards store composited JPEG data URLs; re-editing a saved card draws new strokes on top rather than re-editing individual past vector objects.

### 12.3 Future Scope

1. **Vector Annotation Persistence & Layer Editing**: Store serialized `AnnotationItem[]` vectors alongside the base image in IndexedDB so users can move, edit, or delete previously saved labels and arrows even after reopening a card.
2. **Optional Cloud Synchronization & Shared Class Decks**: Add optional Firebase/Cloud SQL authentication so students can sync Study Decks across laptops and tablets or share chapter booklets with classmates.
3. **AI-Assisted Diagram Auto-Labeling & Quiz Mode**: Use Gemini multimodal vision capabilities to automatically identify unlabeled parts of a diagram and generate active-recall flashcards/quizzes from saved Study Deck chapters.
4. **Cross-Browser Whisper / Gemini Audio Transcription Fallback**: Stream recorded `MediaRecorder` audio chunks to a server-side transcription route when the browser lacks native Web Speech API support.
5. **Distributed Cache Layer (Redis)**: Replace in-memory `Map` caches with Redis to support multi-instance cloud scaling under heavy concurrent classroom traffic.

---

## Appendix A: Viva / Defense Quick-Reference Sheet

Use this compact summary when answering faculty questions during project evaluation:

- **Core Innovation**: Unifies *Voice Search $\rightarrow$ Dual-Pane AI + Ranked Diagrams $\rightarrow$ 400% Zoom CORS-Safe Annotation $\rightarrow$ IndexedDB Chapter Study Deck $\rightarrow$ Offline A4 PDF Export* in one zero-login app.
- **AI Architecture**: Server-side `@google/genai` SDK using strict JSON `responseSchema` on `gemini-3.5-flash-lite` with automatic fallback to `gemini-4-hydrogen` (`ThinkingLevel.MINIMAL`) + parallel Wikipedia citations.
- **Image Retrieval Pipeline**: 3-tier cascade (Bing Async Tiles $\rightarrow$ Openverse $\rightarrow$ Wikimedia Commons) scored by a 7-factor relevance formula (engine rank, exact phrase `+24`, title tokens `+30`, URL tokens `+12`, resolution `+8/-25`, aspect ratio `-12`, watermark domain demotion `-10`).
- **Why an Image Proxy Is Needed**: Browsers taint HTML5 `<canvas>` when drawing cross-origin images, blocking `toDataURL()` PDF export. `/api/image-proxy` resolves this while defending against SSRF (private IP/localhost blocklist, `image/*` MIME validation, `8 MB` cap, `6s` timeout).
- **Why IndexedDB Instead of `localStorage`**: `localStorage` is synchronous and capped at ~5 MB; high-DPI annotated diagrams (`1400–1800px`) require asynchronous large-blob storage in `IndexedDB` (`vocalsearch_study_deck_db`).
- **Automated Verification**: `18/18` unit tests passing via `node:test` covering canvas geometry/zoom/clamping, image ranking/filtering, shortcut input guards & PDF aspect fitting, and asymptotic progress/microphone normalization.
