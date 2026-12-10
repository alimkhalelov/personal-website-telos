---
title: "Goldpac: AI Staging Platform and Styling Studio"
category: "Real Estate AI Platform"
section: "projects"
tags: ["Real Estate AI", "Virtual Staging", "Inline Mini-Apps", "Suburb Personalization", "Vercel Blob", "PostHog CJM"]
summary: "AI-native listing performance platform for Sydney real estate agents uniting personalized suburb flows, interactive quote and ROI mini-apps, mobile virtual staging from stock, and automated growth intelligence."
visibility: "public"
date: "2026-12-10"
---

# Goldpac: AI Staging Platform and Styling Studio

**Goldpac** is an AI-native listing performance platform built for Sydney real estate agents. Instead of sending agents to a static furniture-hire brochure, every link hydrates the agent name, suburb, and property details into an interactive consultation workspace paired with virtual room staging.

- **Case Showcase:** `/projects/goldpac`

## Core Architectural Pillars

### 1. Suburb-Personalized Agent Hydration
Outreach routes under `/r/[campaign]/[agent]/[suburb]/[address]` parse incoming context, clean zero-width tracking artifacts, and hydrate `PersonalizationProvider` before replacing the browser URL cleanly via `history.replaceState`.

### 2. Conversational Mini-App Tag Engine
High-intent prompts intercept locally in 400ms and render inline React components (`Custom Quote Builder`, `ROI Calculator`, `Style Selector`, `Before/After Transformation`, `Portfolio Showcase`, and `Staging Prep Strategy`) directly inside the chat timeline, gating final totals behind `BlurGate` email capture.

### 3. Mobile Virtual Staging and Stock Selection
The companion mobile staging workflow lets stylists attach empty room shots, apply a Sydney Coastal aesthetic, select verified furniture stock items (`Boucle Sofa`, `Oak Table`, `Linen Chair`), queue `1x` to `4x` generation batches, and press-and-hold the result to compare against the empty room.

### 4. Zero-List Blob Caching and PostHog AI Backlog
Public insights and strategy routes avoid Vercel Blob `list()` quota spikes by resolving `articles-index.json` via `head()` and hourly ISR caching, while `/admin` and `/backlog` synthesize PostHog funnel telemetry into ranked ICE experiments.
