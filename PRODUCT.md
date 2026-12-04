# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are ESN (Entreprises de Services Numériques / IT staffing agencies) staff — recruiters, staffing managers, and consultants' managers — who handle consultant CVs and match them against client missions day to day. They juggle many CVs and mission briefs manually and need to move faster without losing trust in what an AI assistant did on their behalf.

## Product Purpose

Esneo helps ESNs manage consultant CVs, analyze client missions, and position consultants against those missions, assisted by AI (automatic extraction, analysis, matching). Success means the user always has clear, reliable feedback when the AI is working: they know what's happening, can't trigger duplicate runs, and see errors when something fails.

## Positioning

Esneo's mechanism is the pipeline itself — CV extraction → mission analysis → weighted positioning score — running under a strict human-in-the-loop contract: the AI proposes, the human validates, nothing publishes unverified, and every failure surfaces instead of hiding. This reliability contract (not the AI capability alone) is the differentiator versus generic CV-parsing or ATS-matching tools.

## Operating Context

- Users upload consultant CVs (PDF/Word) which get extracted into structured candidate records (experience, skills, languages, duration).
- Users paste/import a mission/job description, which gets analyzed for key points, seniority, and expected expertise.
- The system computes a weighted match score per consultant/mission pair, with strengths and gaps explained.
- Everything runs through a durable workflow runtime (`@workflow/next`), so long AI operations must stream visible progress/status rather than run silently.
- Multi-tenant: each ESN organization is isolated (own workspace), with role-based access within an org.

## Capabilities and Constraints

- Tech stack is fixed: Next.js 16 + Supabase + Clerk + Vercel AI SDK. The landing page must work within this stack (App Router, existing Tailwind v4 + shadcn setup).
- No new functional features on the product side during this cycle — current work is a visual redesign of the public marketing landing page only, not new product capability.
- Auth is Clerk; the landing must serve both signed-out (marketing + CTA to sign up) and signed-in (CTA to dashboard) visitors, matching the existing `<Show when="signed-out|signed-in">` pattern.
- French-language product and copy (`fr` locale, Clerk `frFR` localization).

## Brand Commitments

- Product name is **Esneo** — fixed, not up for renaming during this redesign.
- Existing landing copy (headlines, the Extraction/Mission/Positionnement capability framing, the "L'IA propose, vous validez" manifesto, the stop/gain narrative) is validated on substance and should be preserved; only the visual expression is being redesigned, not the message.

## Evidence on Hand

No real customer logos, usage numbers, or testimonials exist yet. The redesign must not fabricate social proof, case studies, or metrics.

## Product Principles

1. Every AI action must show clear, honest status — never a silent operation or a hidden failure.
2. The human always validates before anything is final; the product's trust story is central to its identity, including on the landing page.
3. No new functional scope — this cycle is fiabilisation (reliability) and, for the landing page, visual craft, not feature expansion.
4. Preserve product truth (name, message, stack) while treating the current landing's visual execution as replaceable.

## Accessibility & Inclusion

No project-specific accessibility requirement beyond standard web a11y (existing landing already ships skip-link and focus-visible patterns worth carrying forward).
