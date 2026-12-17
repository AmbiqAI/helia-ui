---
title: Navigation
description: Breadcrumbs, pagination, and the menu components, composed in one island.
---

<script>
  import NavigationShowcase from '#site/islands/NavigationShowcase.svelte';
</script>

Navigation structures are the consuming site's to design; what the package
ships is the set of shadcn pieces they are built from. Breadcrumb, Pagination,
NavigationMenu, and DropdownMenu are all compound components, so they are
assembled in an island rather than inline on this page.

<NavigationShowcase/>
