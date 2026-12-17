---
title: Callouts
description: Persistent guidance, lifecycle notices, and critical documentation context.
---

<script>
  import Callout from '#lib/parts/Callout.svelte';
</script>

Callouts belong in documentation when context must stay visible beside the
content it qualifies. Use feedback components for application state and
snackbars for transient confirmation.

## Core guidance

<div class="helia-callout-stack not-content">
  <Callout title="Note">
    Profiling results vary with board revision, clock configuration, and model
    input shape.
  </Callout>
  <Callout title="Recommended path" tone="tip">
    Start with heliaRT when an application already follows the LiteRT runtime
    model.
  </Callout>
  <Callout title="Calibration complete" tone="success">
    The sensor is ready to record. Use this where a step has finished, and keep
    `tip` for a suggestion the reader has not acted on yet.
  </Callout>
  <Callout title="Important" tone="important">
    Generated model sources and the runtime library must use the same tensor
    arena configuration.
  </Callout>
  <Callout title="Rebuild required" tone="warning">
    Regenerate the deployment bundle after changing the target device or model
    input shape.
  </Callout>
  <Callout title="Data will be replaced" tone="critical">
    The generation command overwrites files in the configured output directory.
  </Callout>
</div>

## Lifecycle and compatibility

<div class="helia-callout-stack not-content">
  <Callout title="Apollo510 only" tone="compatibility">
    This kernel path requires an Apollo510 target and is not available on
    Apollo4 Plus.
  </Callout>
  <Callout title="Experimental API" tone="experimental">
    This interface may change between preview releases. Pin the package version
    before using it in a shared workflow.
  </Callout>
  <Callout title="Deprecated in 1.5" tone="deprecated">
    Replace `legacy_resolver()` with `create_resolver()` before support ends in
    October 2026.
  </Callout>
</div>

## Markdown form

The mdsvex plugin renders aside directives as callouts, so a page written in
plain Markdown needs no import. The four directive names map onto four tones,
a directive label becomes the title, and a directive without one keeps the
default title for its name.

```md
:::note
Directive asides carry the package surface without an import.
:::

:::tip[Pick the directive]
Reach for the component only when the tone has no directive name.
:::
```

:::note
Directive asides carry the package surface without an import.
:::

:::tip[Pick the directive]
Reach for the component only when the tone has no directive name.
:::

:::caution
A directive aside is prose, so a long one reads better as a section.
:::

:::danger[Read before running]
A destructive step earns the strongest tone the directive set offers.
:::

`caution` is the `warning` tone and `danger` is `critical`; the other six tones
have no directive of their own and stay with the component. The Markdown
renditions and `llms.txt` the plugin writes carry the
directive as authored, because they are built from the source rather than from
the rendered page.

## Usage

- Keep the title specific enough to scan without reading the body.
- Reserve critical treatment for destructive or blocking consequences.
- Pair compatibility, experimental, and deprecation notices with exact scope.
- Do not stack multiple callouts when ordinary prose or a checklist is clearer.
