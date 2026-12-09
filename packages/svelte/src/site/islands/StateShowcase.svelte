<!-- SPDX-License-Identifier: BSD-3-Clause -->
<!-- Copyright (c) 2026, Ambiq -->
<!--
  @component
  The Feedback page's state demo: loading, empty and error cards. Port of
  helia-ui's React `StateShowcase` island.
-->
<script lang="ts">
  import { Button } from '#lib/ui/button/index.js';
  import * as Card from '#lib/ui/card/index.js';
  import { Progress } from '#lib/ui/progress/index.js';
  import { Skeleton } from '#lib/ui/skeleton/index.js';
</script>

<div class="not-content grid gap-3 md:grid-cols-3">
  <Card.Root aria-label="Loading content">
    <Card.Header>
      <Card.Description>Loading</Card.Description>
    </Card.Header>
    <Card.Content class="flex flex-col gap-2">
      <Skeleton class="h-24 w-full" />
      <Skeleton class="h-4 w-11/12" />
      <Skeleton class="h-4 w-2/3" />
      <Progress value={62} class="mt-2" />
    </Card.Content>
  </Card.Root>
  <Card.Root class="justify-center text-center">
    <Card.Header>
      <Card.Title>No profiles yet</Card.Title>
      <Card.Description>
        Run a model on hardware to create the first result.
      </Card.Description>
    </Card.Header>
    <Card.Content>
      <Button variant="outline" size="sm">Profile a model</Button>
    </Card.Content>
  </Card.Root>
  <Card.Root class="justify-center text-center">
    <Card.Header>
      <Card.Title>Unable to load results</Card.Title>
      <Card.Description>
        Check the connection and try the request again.
      </Card.Description>
    </Card.Header>
    <Card.Content>
      <Button variant="outline" size="sm">Try again</Button>
    </Card.Content>
  </Card.Root>
</div>
