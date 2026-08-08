<script setup lang="ts">
import { signInSchema } from '@vue-fastify-starter/shared';
import Button from 'primevue/button';
import Card from 'primevue/card';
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
  <main class="mx-auto flex min-h-screen max-w-md items-center px-4 py-12">
    <Card class="w-full shadow-lg">
      <template #title>Anmelden</template>
      <template #content>
        <form class="flex flex-col gap-4" @submit.prevent="submit">
          <InputText
            v-model="email"
            type="email"
            name="email"
            autocomplete="username"
            placeholder="E-Mail"
            aria-label="E-Mail"
          />
          <Password
            v-model="password"
            :feedback="false"
            toggle-mask
            input-class="w-full"
            class="w-full"
            placeholder="Passwort"
            aria-label="Passwort"
            :input-props="{
              name: 'password',
              autocomplete: 'current-password',
            }"
          />

          <Message v-if="error" severity="error">{{ error }}</Message>

          <Button type="submit" label="Anmelden" :loading="loading" />
        </form>

        <p class="mt-4 text-sm text-slate-500">
          Noch kein Konto?
          <RouterLink class="text-primary underline" to="/register">
            Registrieren
          </RouterLink>
        </p>
      </template>
    </Card>
  </main>
</template>
