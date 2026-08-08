<script setup lang="ts">
import { signInSchema } from '@vue-fastify-starter/shared';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Password from 'primevue/password';
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { signIn } from '../lib/auth';

const router = useRouter();
const route = useRoute();

const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');

async function submit() {
  const parsed = signInSchema.safeParse({
    email: email.value,
    password: password.value,
  });

  if (!parsed.success) {
    error.value = 'Bitte E-Mail und Passwort eingeben.';
    return;
  }

  loading.value = true;
  error.value = '';

  const { error: authError } = await signIn.email(parsed.data);

  loading.value = false;

  if (authError) {
    error.value = authError.message ?? 'Anmeldung fehlgeschlagen.';
    return;
  }

  const redirect = route.query.redirect;
  await router.push(typeof redirect === 'string' ? redirect : '/');
}
</script>

<template>
  <main class="flex min-h-screen items-center p-3 sm:p-6">
    <section
      class="mx-auto grid min-h-[min(760px,calc(100vh-3rem))] w-full max-w-6xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/50 lg:grid-cols-[1.05fr_0.95fr]"
    >
      <aside
        class="blueprint-grid relative flex min-h-64 flex-col overflow-hidden bg-[#263ff2] p-7 text-white sm:p-10 lg:p-14"
      >
        <div class="flex items-center gap-3">
          <span class="brand-mark bg-white! text-[#263ff2]!">VF</span>
          <span class="font-semibold tracking-tight">Vue Fastify</span>
        </div>

        <div class="my-auto max-w-xl py-12 lg:py-20">
          <p class="technical-label mb-5 text-[#c9f55d]">
            // Start. Ship. Repeat.
          </p>
          <h2
            class="text-4xl leading-[1.05] font-semibold tracking-[-0.04em] sm:text-5xl lg:text-6xl"
          >
            Deine nächste Idee beginnt hier.
          </h2>
          <p class="mt-6 max-w-md text-base leading-7 text-indigo-100">
            Ein fokussierter Vue- und Fastify-Starter für Produkte, die nicht
            nach Starter aussehen.
          </p>
        </div>

        <div class="flex flex-wrap gap-2" aria-label="Enthaltener Tech-Stack">
          <span
            v-for="item in ['Vue 3', 'Fastify', 'TypeScript', 'Better Auth']"
            :key="item"
            class="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 font-mono text-xs"
          >
            {{ item }}
          </span>
        </div>
        <span
          class="absolute -right-8 -bottom-20 font-mono text-[12rem] leading-none font-bold text-white/5"
          aria-hidden="true"
          >01</span
        >
      </aside>

      <div
        class="paper-grid flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16"
      >
        <div class="w-full max-w-sm">
          <p class="technical-label mb-4 text-[#3448f5]">// Welcome back</p>
          <h1 class="text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Anmelden
          </h1>
          <p class="mt-3 leading-6 text-slate-500">
            Melde dich an, um dort weiterzumachen, wo du aufgehört hast.
          </p>

          <form class="flex flex-col gap-5 pt-2" @submit.prevent="submit">
            <div class="h-2" aria-hidden="true" />
            <div class="flex flex-col gap-2">
              <label for="email" class="text-sm font-medium text-slate-700"
                >E-Mail</label
              >
              <InputText
                id="email"
                v-model="email"
                type="email"
                name="email"
                autocomplete="username"
                placeholder="name@beispiel.de"
                class="w-full"
              />
            </div>
            <div class="flex flex-col gap-2">
              <label for="password" class="text-sm font-medium text-slate-700"
                >Passwort</label
              >
              <Password
                v-model="password"
                :feedback="false"
                toggle-mask
                input-id="password"
                input-class="w-full"
                class="w-full"
                placeholder="Dein Passwort"
                :input-props="{
                  name: 'password',
                  autocomplete: 'current-password',
                }"
              />
            </div>

            <Message v-if="error" severity="error">{{ error }}</Message>

            <Button
              type="submit"
              label="Anmelden"
              icon="pi pi-arrow-right"
              icon-pos="right"
              :loading="loading"
              class="mt-1 w-full"
            />
          </form>

          <p class="mt-6 text-center text-sm text-slate-500">
            Noch kein Konto?
            <RouterLink
              class="font-medium text-blue-700 hover:text-blue-800"
              to="/register"
            >
              Registrieren
            </RouterLink>
          </p>
        </div>
      </div>
    </section>
  </main>
</template>
