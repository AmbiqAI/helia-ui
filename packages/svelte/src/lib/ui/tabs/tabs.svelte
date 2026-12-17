<script lang="ts">
  import { Tabs as TabsPrimitive } from 'bits-ui';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    value = $bindable(''),
    class: className,
    ...restProps
  }: TabsPrimitive.RootProps = $props();
</script>

<!-- `group/tabs` and the orientation-keyed direction are helia-ui's, so the
     list and triggers can key their layout off the root's orientation. -->
<TabsPrimitive.Root
  bind:ref
  bind:value
  data-slot="tabs"
  class={cn(
    'group/tabs flex gap-2 data-[orientation=horizontal]:flex-col',
    className,
  )}
  {...restProps}
/>
