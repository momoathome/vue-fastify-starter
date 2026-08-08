<script setup lang="ts">
import { signUpSchema } from '@vue-fastify-starter/shared';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import Password from 'primevue/password';
import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { signUp } from '../lib/auth';

const router = useRouter();

const name = ref('');
const email = ref('');
const password = ref('');
const loading = ref(false);
const error = ref('');

async function submit() {
  const parsed = signUpSchema.safeParse({
    name: name.value,
    email: email.value,
    password: password.value,
  });

  if (!parsed.success) {
    error.value =
      parsed.error.issues[0]?.message ?? 'Bitte alle Felder ausfüllen.';
    return;
  }

  loading.value = true;
  error.value = '';

  const { error: authError } = await signUp.email(parsed.data);

  loading.value = false;

  if (authError) {
    error.value = authError.message ?? 'Registrierung fehlgeschlagen.';
    return;
  }

  await router.push('/');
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
            // Ready when you are
          </p>
          <h2
            class="text-4xl leading-[1.05] font-semibold tracking-[-0.04em] sm:text-5xl lg:text-6xl"
          >
            Von null auf produktiv.
          </h2>
          <p class="mt-6 max-w-md text-base leading-7 text-indigo-100">
            Auth, API, Datenbank und UI sind verbunden. Du konzentrierst dich
            auf das Produkt.
          </p>
        </div>

        <div class="flex items-center gap-3 font-mono text-xs text-indigo-100">
          <span
            class="size-2 rounded-full bg-[#c9f55d] shadow-[0_0_0_5px_rgb(201_245_93_/_0.12)]"
          />
          SYSTEM READY
        </div>
        <span
          class="absolute -right-8 -bottom-20 font-mono text-[12rem] leading-none font-bold text-white/5"
          aria-hidden="true"
          >02</span
        >
      </aside>

      <div
        class="paper-grid flex items-center justify-center px-6 py-12 sm:px-12 lg:px-16"
      >
        <div class="w-full max-w-sm">
          <p class="technical-label mb-4 text-[#3448f5]">// Create account</p>
          <h1 class="text-3xl font-semibold tracking-[-0.03em] text-slate-950">
            Konto erstellen
          </h1>
          <p class="mt-3 leading-6 text-slate-500">
            Einmal registrieren, dann kann dein Projekt beginnen.
          </p>

          <form class="flex flex-col gap-5 pt-2" @submit.prevent="submit">
            <div class="h-2" aria-hidden="true" />
            <div class="flex flex-col gap-2">
              <label for="name" class="text-sm font-medium text-slate-700"
                >Name</label
              >
              <InputText
                id="name"
                v-model="name"
                name="name"
                autocomplete="name"
                placeholder="Max Mustermann"
                class="w-full"
              />
            </div>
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
                toggle-mask
                input-id="password"
                input-class="w-full"
                class="w-full"
                placeholder="Mindestens 8 Zeichen"
                :input-props="{
                  name: 'password',
                  autocomplete: 'new-password',
                }"
              />
            </div>

            <Message v-if="error" severity="error">{{ error }}</Message>

            <Button
              type="submit"
              label="Konto erstellen"
              icon="pi pi-arrow-right"
              icon-pos="right"
              :loading="loading"
              class="mt-1 w-full"
            />
          </form>

          <p class="mt-6 text-center text-sm text-slate-500">
            Bereits registriert?
            <RouterLink
              class="font-medium text-blue-700 hover:text-blue-800"
              to="/login"
            >
              Anmelden
            </RouterLink>
          </p>
        </div>
      </div>
    </section>
  </main>
</template>
