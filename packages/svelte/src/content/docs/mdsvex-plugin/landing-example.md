---
title: Landing page example
description: A splash-template landing page that keeps the left sidebar, which is what the shell's sidebar option does for a product site.
template: splash
hero:
  title: Landing page example
  tagline: A splash template with the navigation still beside it.
---

This page is `template: splash`, which is the template a product site uses for
its landing page, and a splash page has no sidebar by default. The site sets
`sidebarMode: 'always'` in its shell config, so the navigation is still here at
desktop widths and a reader who arrives on the landing page can see the rest of
the site from it.

Nothing on the page asks for that. The option is the site's, set once in
its shell config, and every splash page it has behaves the same way.

## What the option changes

The shell decides whether a page has a sidebar from its template and this
option, once per route, and that one decision reaches the frame and the layout
widths. Neither template is replaced, so the sidebar here is the one every
other page draws, with the site's own navigation in it.

At narrow widths nothing changes: the sidebar is off-canvas here exactly as it
is on every other page of the site, and whatever opens it there opens it here.
