---
title: "Agent Platform: What if you can ship with AI agents like you scroll social media posts?"
category: "Multi-Agent Workspace and A2UI Feed"
section: "projects"
tags: ["Agent Platform", "Parallel Agents", "A2UI", "Kanban Board", "Local Bridge API", "Provider Quotas", "Zero-Backend Demo"]
summary: "What if you can ship with AI agents like you scroll social media posts? An urgency-ranked feed and Kanban board for parallel AI coding sessions, structured A2UI decision blocks, branching replies, and live compute quotas."
visibility: "public"
date: "2026-12-05"
---

# Agent Platform: What if you can ship with AI agents like you scroll social media posts?

**Agent Platform** turns four or five parallel coding agent sessions into one calm social feed paired with a Kanban board (`https://alimkhalelov.github.io/rbth-agent-platform/`). Instead of digging through 300 lines of mixed terminal logs or switching windows to check rate limits, builders triage active runs, click structured A2UI decision controls inside cards, and inspect compute quotas in one place.

- **Live Demo:** https://alimkhalelov.github.io/rbth-agent-platform/
- **GitHub Repository:** https://github.com/alimkhalelov/rbth-agent-platform
- **App Store Showcase:** https://alim.dest.page/projects/rbth-agent-platform

## Core System Principles

### 1. Urgency Ranking Over Raw Timestamps
Running workers, blocked pipelines, and open human decisions rise to the top of the feed, while finished or idle sessions settle underneath.

### 2. 13 Structured A2UI Interactive Blocks
Agents emit structured JSON blocks instead of prose walls: `KpiMetricRow`, `Chart`, `DecisionCard`, `ComparisonTable`, `PollBattle`, `TaskList`, `Stepper`, `FilterableDataTable`, `RiskCard`, `OptionsGrid`, `BudgetBreakdown`, `Timeline`, and `SettingsSectionList`. Users vote, toggle checklists, or confirm choices directly inside the post.

### 3. Stationary Geometry and Dual Feed/Board Views
A `240px` left rail, a centered `600px` feed column, and a symmetrical right gutter keep layout stable when opening the branching reply drawer on the right edge. Switching between Feed and Kanban Board (`By Project` or `By Status`) uses the same card renderer.

### 4. Transcripts Separated from Branching Replies
Clicking a card opens the full chronological session transcript as chat bubbles alongside its interactive widgets. Clicking Reply opens Reddit-style nested branches where each comment can dispatch a follow-up prompt to a worker.

### 5. Provider-Agnostic Bridge and Peripheral Quotas
Full multi-paragraph prompts and replies work across Claude Code, Codex, Cursor, Gemini CLI, OpenCode, or local language servers via five JSON endpoints (`GET /api/feed`, `POST /api/post`, `POST /api/reply`, `POST /api/pin-project`, `GET /api/providers`), with two-line quota meters tracking weekly remaining percentage and five-hour sliding windows in the bottom-left rail.
