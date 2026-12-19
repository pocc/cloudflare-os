# Personal global profile

Save durable working preferences in **Profile → Personal global profile**. They apply to your agent
turns across new and existing workspaces without creating or importing a workspace file.

## Generating a concise profile

The profile editor provides three ways to build and maintain your global profile:

- **Generate from my work (or Refresh from my work):** Opens a dedicated private workspace with a
  guided research prompt. You explicitly choose which connected resources (email, chat, docs,
  calendar, issue trackers, repositories, or directories) the agent may inspect, or opt for a short
  interview instead. The agent researches broadly across your authorized work, challenges its own
  draft to remove generic defaults and temporary project details, asks at most 0–3 unresolved
  questions, explains why each preference was suggested, and compiles a paste-ready profile
  targeting **~300 tokens or fewer**.
- **Quick builder:** A lightweight inline builder inside Profile settings that compiles structured
  selections into a compact five-section Markdown draft (`About me`, `How I think`,
  `How I consume information`, `How I communicate`, `How to work with me`). Applying fills the
  editor for review without saving automatically.
- **Direct editing:** Edit or paste plain Markdown directly (compatible with portable
  `AGENTS.md`-style instructions). **Discard edits** restores the saved text; **Clear saved
  profile → Confirm clear** removes it from future turns.

Empty or whitespace-only profiles add nothing to the prompt.

## Scope and precedence

Platform/system instructions, deployment policy, and explicit task/workspace instructions (including
selected skills) take precedence. Personal defaults are model-guided preferences, not authorization
controls.

Shared workspaces use the invoking participant's profile, not the owner's, through the user
identity recorded for the invocation. A turn keeps one snapshot across tool calls, retries, and
compaction; a new turn or a resume after restart reads the current document.

## Privacy

The document is stored in your User Durable Object, not in public profile metadata or workspace
state. Only the authenticated settings API can edit it; gadgets and agent tools cannot modify it
directly. Inference receives it transiently, outside the shared static prefix and behind workspace
and per-edit cache salts. Compaction uses the transcript-only summarizer when a personal profile is
present.

**Do not store secrets here.** Your model provider receives the text, and an LLM may disclose or
paraphrase it in shared replies, artifacts, or summaries. Clearing it does not erase earlier outputs
or purge provider caches or logs.

## Context budget and limits

- **Recommended runtime size:** ~300 tokens (the editor shows a live estimate and gently encourages
  tightening above 500 tokens so recurring context stays small).
- **Hard length limit:** Saves accept up to **8,000 UTF-16 code units** (an emoji may count as two)
  without truncation.
- **Model budget protection:** The formatted block reserves one token per UTF-8 byte, capped at
  **one quarter of the model's input budget**; a turn over that cap fails visibly. Previous usage
  measurements receive the full reserve because they may predate an edit, so compaction can happen
  early. The model's overall context limits still apply.
