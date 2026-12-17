---
title: Landing pages
description: Compose a bounded product introduction with shared layout and surface controls.
---

<script>
  import Landing from '#lib/parts/Landing.svelte';
  import Hero from '#lib/parts/Hero.svelte';
  import Card from '#lib/parts/Card.svelte';
  import CardHeader from '#lib/parts/CardHeader.svelte';
  import CardContent from '#lib/parts/CardContent.svelte';
  import CardActions from '#lib/parts/CardActions.svelte';
  import Button from '#lib/parts/Button.svelte';
  import AsciiTerminal from '#lib/parts/AsciiTerminal.svelte';
  import Band from '#lib/parts/Band.svelte';
</script>

`Landing` bounds its content to the shared landing width and separates sections.
Product pages own their headings, links, and composition. This centered example
uses `palette="neutral"` for its action and `size="compact"` for its heading.

<Landing>
  <Hero align="center" size="compact" palette="neutral" titleAs="h2" summary="A centered, compact introduction with actions below it.">
    {@html 'Centered compact hero'}
    {#snippet actions()}

      <Button href="#surface-controls">Explore surface controls</Button>
    {/snippet}
  </Hero>

  <Hero eyebrowStyle="brand" eyebrow="Official product mark" eyebrowIcon="/helia-ui/svelte/brand/hero-product.svg" align="start" size="default" titleAs="h2" summary="Existing start alignment and display size remain the defaults.">
    {@html 'Default hero'}
  </Hero>
<Band title="A band inside the landing container" titleAs="h2">
  <p>Band content keeps the same inline edges as the bounded hero above it.</p>
</Band>
<Band tone="muted"><p>Muted sections share the same content edges.</p></Band>
<Band tone="contrast"><p>Contrast sections share the same content edges.</p></Band>
<Band tone="tinted"><p>Tinted sections share the same content edges.</p></Band>
</Landing>

`eyebrowStyle="brand"` uses the shared responsive product-name scale and a 32px icon. Labels keep the compact default. Custom hero compositions can use the `helia-hero__brand` class on their identity row; `--helia-hero-brand-ink` sets its foreground when outside a shared contrast surface.

The `eyebrowIcon` URL replaces the decorative accent dot with a product mark. The eyebrow text supplies its accessible name.

## Surface controls

Switch the outer page between light and dark. The ink card retains readable
text, links, actions, and keyboard focus in either theme.

<Card tone="ink">
  <CardHeader eyebrow="Ink surface" titleAs="h3">
    A complete dark surface
  </CardHeader>
  <CardContent>
    Body text and [a prose link](#surface-controls) use this surface's
    foreground.
  </CardContent>
  <CardActions>
    <Card tone="ink">
      <CardContent>
        <p>A nested ink card has a visible boundary.</p>
      </CardContent>
    </Card>
    <Button href="#surface-controls">Primary action</Button>
    <Button variant="secondary" href="#surface-controls">
      Secondary action
    </Button>
    <Button variant="ghost" href="#surface-controls">
      Ghost action
    </Button>
  </CardActions>
</Card>

## Window transcript

The optional `frame="window"` keeps transcript and commands-only copy behavior.
The dots are decorative; the title belongs to the product using the terminal.

<AsciiTerminal
  frame="window"
  title="Build a model"
  copy="commands"
  lines={[
    { kind: 'command', text: 'tool build model' },
    {
      kind: 'output',
      text: 'Inspect the generated files before integrating them.',
    },
  ]}
/>

<Card tone="ink">
  <CardContent>
    <AsciiTerminal
      frame="window"
      tone="dark"
      title="Inspect results"
      copy="commands"
      lines={[{ kind: 'command', text: 'tool inspect results' }]}
    />
  </CardContent>
</Card>

## Contrast band controls

<Band tone="contrast">
  <h2>Keep control surfaces readable</h2>
  <p>
    A dark band supplies its own text, card and button colors in either page
    theme. <a href="#surface-controls">Compare surface choices</a>.
  </p>
  <Card>
    <CardContent>
      <p>A nested card remains readable.</p>
      <a href="#surface-controls">Read the surface examples</a>
    </CardContent>
  </Card>
  <Card tone="ink">
    <CardContent>
      <p>A nested ink card has a visible boundary.</p>
    </CardContent>
  </Card>
  <!-- Joined: helia-ui's MDX dropped the whitespace between these two, and Svelte
       would render it as a space beside the buttons' own margin. -->
  <Button href="#surface-controls">Primary action</Button><Button
    href="#surface-controls"
    variant="secondary">Secondary action</Button>
</Band>

## Neutral product hero

<Hero
  variant="contrast"
  palette="neutral"
  titleAs="h2"
  badge="v1.0"
  summary="Neutral emphasis leaves semantic success and terminal colors unchanged."
>{@html 'Build with <em>clear choices</em>'}
  {#snippet actions()}
    <Button href="#surface-controls">
      Get started
    </Button>
    <Button href="#surface-controls" variant="secondary">
      Explore examples
    </Button>
  {/snippet}
</Hero>

## Section-sized quickstart with fixed terminal tone

`size="section"` keeps supporting content on the section heading scale. The
`media` slot lets a window terminal retain its own frame.

<Hero
  palette="neutral"
  titleAs="h2"
  eyebrow="heliaAOT · Ahead-of-time compiler"
  size="section"
>{@html 'Keep the command readable'}
  {#snippet summary()}
    <p>
      Read the <a href="#surface-controls">setup guide</a> before running the
      command.
    </p>
  {/snippet}
  {#snippet media()}
  <AsciiTerminal
    tone="dark"
    frame="window"
    title="Build"
    lines={[{ kind: 'command', text: 'tool build model' }]}
    copy="commands"
  />
  {/snippet}
</Hero>
