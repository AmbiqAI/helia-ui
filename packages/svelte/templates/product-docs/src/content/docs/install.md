---
title: Install
description: Get the product onto a machine and prove it runs.
---

<script>
  import AsciiTerminal from '@ambiqai/helia-ui-svelte/parts/AsciiTerminal';
  import CodeTabs from '@ambiqai/helia-ui-svelte/parts/CodeTabs';
</script>

State the prerequisites plainly, then give the shortest path that ends in a
command whose output proves the install worked.

:::note[Prerequisites]
Name the versions, not the ranges. A reader who has something older should be
able to tell from this box alone.
:::

## Install

<CodeTabs
ariaLabel="Installer"
tabs={[
{ label: 'pip', language: 'sh', code: 'pip install product-name' },
{ label: 'uv', language: 'sh', code: 'uv add product-name' },
{
label: 'From source',
language: 'sh',
code: [
'git clone https://github.com/AmbiqAI/PRODUCT-REPO-NAME.git',
'cd PRODUCT-REPO-NAME',
'pip install -e .',
].join('\n'),
},
]}
/>

## Verify

1. Check the version the installer resolved.

   ```sh
   product-name --version
   ```

2. Run the built-in self check.

   ```sh
   product-name doctor
   ```

3. Confirm the output matches the transcript below. If it does not, the
   prerequisites above are the first thing to re-read.

<AsciiTerminal
title="Expected output"
tone="dark"
lines={[
{ kind: 'command', text: 'product-name doctor' },
{ kind: 'muted', text: 'Checking environment…' },
{ kind: 'output', text: '' },
{ kind: 'output', text: ' PYTHON 3.12.4' },
{ kind: 'output', text: ' PRODUCT 0.1.0' },
{ kind: 'output', text: '' },
{ kind: 'success', text: '✓ Environment looks good' },
]}
/>

:::tip
Keep this transcript honest. If the output changes, change the page in the
same commit.
:::
