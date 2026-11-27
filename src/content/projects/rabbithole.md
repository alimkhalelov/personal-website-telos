---
title: "Rabbithole: Make fun mini-apps for life and friends in 5s"
category: "Interactive Social Apps and AI Canvas"
section: "projects"
tags: ["Rabbithole", "A2UI", "JTBD Idea Roulette", "FigJam Canvas", "Gemini Live", "Zero-Backend SPA", "HTML Sandbox"]
summary: "Make fun mini-apps for life and friends in 5s. Zero-backend social feed where users spin JTBD Idea Roulette slots or describe an app to generate, remix, and co-edit interactive A2UI interfaces."
visibility: "public"
date: "2026-11-26"
---

# Rabbithole: Living Apps Feed and FigJam Canvas Studio

**Rabbithole** lets anyone make fun mini-apps for life and friends in 5s inside a zero-backend single-page web application (`https://rbth.vercel.app`). Instead of posting static screenshots or plain links, creators publish working micro-applications directly inside feed cards and co-edit them live on a FigJam-style canvas.

[![Live Platform](https://img.shields.io/badge/Live%20Platform-rbth.vercel.app-38bdf8?style=flat-square)](https://rbth.vercel.app)
[![App Store Showcase](https://img.shields.io/badge/App%20Store%20Card-%2Fprojects%2Frabbithole-10b981?style=flat-square)](https://alim.dest.page/projects/rabbithole)

## Core Architectural Pillars

### 1. JTBD Idea Roulette and Natural Language Composer
Users can type a prompt up to 280 characters, paste raw HTML to mount a sandboxed widget, or spin the JTBD Idea Roulette (`Help me [job] when [context] without [friction]`) backed by a compatibility graph of 29 jobs, 24 contexts, and 24 frictions.

### 2. 24-Block A2UI Component Catalog
The runtime renderer (`renderA2UIBlock`) turns structured JSON blocks into live checklists, mortgage and budget sliders, filterable tables, swipe card decks, memory grids, head-to-head polls, timelines, and auto-resizing sandboxed HTML embeds.

### 3. FigJam Canvas Studio and Dual-Model AI Co-Editing
Opening any post in `#right-porthole` launches an infinite pan-and-zoom canvas (`0.35x` to `2.2x`) with sticky notes, shapes, curved connectors, freehand marker ink, radial stamps, and dual-model AI co-editing (`gemini-3.1-flash-live-preview` for live voice plus `gemini-3-flash-preview` for targeted worker-cursor block edits).

### 4. Four Live Surface Skins & Progressive Origami Reveal
Generated and remixed apps unfold block-by-block via `origami-hinge-unfold` and support instant switching across four visual skins (`Dark`, `Paper`, `Retro`, `Blueprint`).
