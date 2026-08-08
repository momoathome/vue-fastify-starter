<script setup lang="ts">
import { signUpSchema } from '@vue-fastify-starter/shared';
import Button from 'primevue/button';
import Card from 'primevue/card';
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
  <main class="mx-auto flex min-h-screen max-w-md items-center px-4 py-12">
    <Card class="w-full shadow-lg">
      <template #title>Konto erstellen</template>
      <template #content>
        <form class="flex flex-col gap-4" @submit.prevent="submit">
          <InputText
            v-model="name"
            name="name"
            autocomplete="name"
            placeholder="Name"
            aria-label="Name"
          />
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
            toggle-mask
            input-class="w-full"
            class="w-full"
            placeholder="Passwort (mind. 8 Zeichen)"
            aria-label="Passwort"
            :input-props="{ name: 'password', autocomplete: 'new-password' }"
          />

          <Message v-if="error" severity="error">{{ error }}</Message>

          <Button type="submit" label="Registrieren" :loading="loading" />
        </form>

        <p class="mt-4 text-sm text-slate-500">
          Bereits registriert?
          <RouterLink class="text-primary underline" to="/login">
            Anmelden
          </RouterLink>
        </p>
      </template>
    </Card>
  </main>
</template>
