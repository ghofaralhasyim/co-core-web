<script setup lang="ts">
const route = useRoute();
const currentTime = ref("");

onMounted(() => {
  const tick = () => {
    currentTime.value =
      new Date().toISOString().replace("T", " ").slice(0, 19) + "Z";
  };
  tick();
  const t = setInterval(tick, 1000);
  onUnmounted(() => clearInterval(t));
});
</script>

<template>
  <div class="min-h-screen bg-terminal-bg text-terminal-text font-mono">
    <!-- Scanline overlay -->
    <div
      class="pointer-events-none fixed inset-0 z-50 opacity-[0.025]"
      style="
        background: repeating-linear-gradient(
          0deg,
          transparent,
          transparent 2px,
          rgba(0, 0, 0, 0.8) 2px,
          rgba(0, 0, 0, 0.8) 4px
        );
      "
    />

    <!-- Nav -->
    <header
      class="sticky top-0 z-40 border-b border-terminal-border bg-terminal-surface/95 backdrop-blur-sm"
    >
      <div class="max-w-7xl mx-auto px-6 py-0 flex items-stretch">
        <!-- Logo -->
        <div
          class="flex items-center gap-3 pr-8 border-r border-terminal-border"
        >
          <img
            src="@/assets/img/co-core.png"
            alt="co-core"
            width="36"
            height="36"
            class="aspect-square h-10 w-10 object-contain"
          />
          <span
            class="text-terminal-bright tracking-[0.18em] text-xs uppercase whitespace-nowrap font-bold"
          >
            co-core
          </span>
        </div>

        <!-- Nav links -->
        <nav class="flex items-stretch gap-0 ml-0">
          <NuxtLink
            to="/projects"
            class="flex items-center gap-2 px-5 py-4 text-xs tracking-widest uppercase border-r border-terminal-border transition-colors"
            :class="
              $route.path === '/projects'
                ? 'text-terminal-green bg-terminal-green/5'
                : 'text-terminal-subtle hover:text-terminal-text hover:bg-terminal-muted/30'
            "
          >
            <span>▶</span> review
          </NuxtLink>
          <NuxtLink
            to="/"
            class="flex items-center gap-2 px-5 py-4 text-xs tracking-widest uppercase border-r border-terminal-border transition-colors"
            :class="
              $route.path === '/'
                ? 'text-terminal-green bg-terminal-green/5'
                : 'text-terminal-subtle hover:text-terminal-text hover:bg-terminal-muted/30'
            "
          >
            <span>◈</span> projects
          </NuxtLink>
        </nav>

        <!-- Spacer + clock -->
        <div class="flex-1 flex items-center justify-end">
          <span class="text-terminal-dim text-xs tabular-nums">
            {{ currentTime
            }}<span class="animate-blink ml-0.5 text-terminal-green">_</span>
          </span>
        </div>
      </div>
    </header>

    <!-- Page content -->
    <NuxtPage />
  </div>
</template>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
}

::selection {
  background: rgba(74, 222, 128, 0.2);
  color: #b8cfb8;
}

::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}
::-webkit-scrollbar-track {
  background: #0e0f0e;
}
::-webkit-scrollbar-thumb {
  background: #2a2e2a;
}
::-webkit-scrollbar-thumb:hover {
  background: #3d433d;
}

html {
  font-size: 14px;
}
body {
  margin: 0;
  background: #0e0f0e;
  color: #8fa88f;
  -webkit-font-smoothing: antialiased;
}

input:-webkit-autofill,
input:-webkit-autofill:focus {
  -webkit-text-fill-color: #b8cfb8;
  -webkit-box-shadow: 0 0 0px 1000px #0e0f0e inset;
}

input[type="number"]::-webkit-outer-spin-button,
input[type="number"]::-webkit-inner-spin-button {
  -webkit-appearance: none;
}
input[type="number"] {
  -moz-appearance: textfield;
}
</style>
