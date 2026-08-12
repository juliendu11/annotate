<script setup lang="ts">
import { PencilRuler, Ruler, Frame, Lock, ImagePlus, MousePointer2, Download, ArrowRight, Check } from '@lucide/vue'

const features = [
  {
    icon: Ruler,
    title: 'Exact dimensions, always',
    body: "Annotations are stored in the image's real coordinates, not screen pixels. Zoom, resize your window, whatever — export and you get back the exact same resolution you opened, down to the pixel.",
  },
  {
    icon: Frame,
    title: 'One image, not a whiteboard',
    body: 'No infinite canvas, no multiple pages, no workspace to get lost in. The tool opens exactly one image, and the workspace is exactly that image — nothing more.',
  },
  {
    icon: Lock,
    title: 'Never leaves your browser',
    body: "There's no server and no upload. Your image is decoded, annotated, and exported entirely on your machine, start to finish.",
  },
]

const steps = [
  { icon: ImagePlus, label: 'Open or drop an image' },
  { icon: MousePointer2, label: 'Circle it, point at it' },
  { icon: Download, label: 'Export at full resolution' },
]
</script>

<template>
  <div class="min-h-screen bg-neutral-50 text-neutral-900">
    <header class="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
      <div class="flex items-center gap-2">
        <PencilRuler class="h-5 w-5" />
        <span class="text-sm font-semibold">Annotate</span>
      </div>
      <RouterLink
        to="/app"
        class="flex items-center gap-1.5 rounded-md bg-neutral-900 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-700"
      >
        Open editor
        <ArrowRight class="h-3.5 w-3.5" />
      </RouterLink>
    </header>

    <section class="mx-auto grid max-w-5xl items-center gap-12 px-6 pb-20 pt-10 md:grid-cols-2 md:pt-16">
      <div>
        <p class="mb-4 inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-500">
          <Lock class="h-3 w-3" />
          100% local, no upload
        </p>
        <h1 class="text-4xl font-bold tracking-tight text-balance sm:text-5xl">Draw on your images. Keep every pixel.</h1>
        <p class="mt-5 text-lg leading-relaxed text-neutral-600 text-pretty">
          A small, focused tool for circling and pointing things out on a screenshot or photo — right in your browser. No infinite
          whiteboard to get lost in, no resized export that no longer matches your original.
        </p>
        <div class="mt-8 flex flex-wrap items-center gap-3">
          <RouterLink
            to="/app"
            class="flex items-center gap-2 rounded-md bg-neutral-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-700"
          >
            Open the editor
            <ArrowRight class="h-4 w-4" />
          </RouterLink>
          <a href="#why" class="rounded-md px-5 py-3 text-sm font-medium text-neutral-600 transition-colors hover:text-neutral-900">
            Why this exists
          </a>
        </div>
      </div>

      <div class="relative">
        <div class="overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
          <div class="flex items-center gap-1.5 border-b border-neutral-200 bg-neutral-50 px-3 py-2">
            <span class="h-2.5 w-2.5 rounded-full bg-neutral-300" />
            <span class="h-2.5 w-2.5 rounded-full bg-neutral-300" />
            <span class="h-2.5 w-2.5 rounded-full bg-neutral-300" />
          </div>
          <div class="relative aspect-[4/3] bg-gradient-to-br from-indigo-400 via-blue-400 to-sky-200">
            <svg viewBox="0 0 400 300" class="absolute inset-0 h-full w-full">
              <path
                d="M120 90 C140 60 220 58 250 85 C282 113 271 166 229 179 C184 193 108 176 99 140 C94 117 106 99 120 90 Z"
                fill="none"
                stroke="#e03131"
                stroke-width="3.5"
                stroke-linecap="round"
              />
              <path d="M55 235 C 95 213 132 194 168 176" stroke="#e03131" stroke-width="3.5" stroke-linecap="round" fill="none" />
              <path
                d="M153 167 L 171 175 L 159 191"
                stroke="#e03131"
                stroke-width="3.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                fill="none"
              />
            </svg>
          </div>
        </div>
        <div class="absolute -bottom-4 -right-4 flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-medium text-neutral-600 shadow-md sm:-right-8">
          <Check class="h-3.5 w-3.5 text-emerald-600" />
          4032 × 3024 in, 4032 × 3024 out
        </div>
      </div>
    </section>

    <section id="why" class="border-t border-neutral-200 bg-white py-20">
      <div class="mx-auto max-w-5xl px-6">
        <h2 class="text-2xl font-semibold tracking-tight">Why this exists</h2>
        <p class="mt-4 max-w-2xl text-neutral-600 leading-relaxed text-pretty">
          Most annotation tools fall into one of two traps. Either they're full whiteboard apps — infinite canvas, multiple
          pages, far more than you need just to circle one thing on one screenshot. Or they let you draw freely, then export a
          resized, re-rasterized copy that no longer matches your original image. This tool does one thing: your image stays
          your image. Draw a circle, add an arrow, export — and the file you get back is exactly the size of the one you
          opened.
        </p>

        <div class="mt-12 grid gap-8 sm:grid-cols-3">
          <div v-for="feature in features" :key="feature.title" class="rounded-xl border border-neutral-200 bg-white p-5">
            <div class="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-900 text-white">
              <component :is="feature.icon" class="h-4.5 w-4.5" />
            </div>
            <h3 class="font-semibold">{{ feature.title }}</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-neutral-600 text-pretty">{{ feature.body }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="py-20">
      <div class="mx-auto max-w-5xl px-6">
        <h2 class="text-2xl font-semibold tracking-tight">How it works</h2>
        <div class="mt-10 grid gap-6 sm:grid-cols-3">
          <div
            v-for="(step, index) in steps"
            :key="step.label"
            class="flex items-center gap-4 rounded-xl border border-neutral-200 bg-white p-5"
          >
            <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-sm font-semibold text-neutral-500">
              {{ index + 1 }}
            </div>
            <div class="flex items-center gap-2 text-sm font-medium text-neutral-800">
              <component :is="step.icon" class="h-4 w-4 text-neutral-500" />
              {{ step.label }}
            </div>
          </div>
        </div>

        <div class="mt-14 flex justify-center">
          <RouterLink
            to="/app"
            class="flex items-center gap-2 rounded-md bg-neutral-900 px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-neutral-700"
          >
            Open the editor
            <ArrowRight class="h-4 w-4" />
          </RouterLink>
        </div>
      </div>
    </section>

    <footer class="border-t border-neutral-200 py-8">
      <div class="mx-auto flex max-w-5xl flex-col items-center gap-2 px-6 text-center text-xs text-neutral-400 sm:flex-row sm:justify-between sm:text-left">
        <span>Annotate — a small, local-first image annotation tool.</span>
        <span>No accounts. No cloud. No infinite canvas.</span>
      </div>
    </footer>
  </div>
</template>
