<script setup lang="ts">
import type { Todo } from '@vue-fastify-starter/shared';
import { createTodoSchema } from '@vue-fastify-starter/shared';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Checkbox from 'primevue/checkbox';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { ApiError, api } from '../lib/api';
import { signOut, useSession } from '../lib/auth';

const router = useRouter();
const session = useSession();

const todos = ref<Todo[]>([]);
const title = ref('');
const loading = ref(false);
const error = ref('');

function report(cause: unknown) {
  error.value =
    cause instanceof ApiError
      ? cause.message
      : cause instanceof Error
        ? cause.message
        : 'Unbekannter Fehler';
}

async function loadTodos() {
  error.value = '';
  try {
    todos.value = await api.todos.list();
  } catch (cause) {
    report(cause);
  }
}

async function addTodo() {
  const parsed = createTodoSchema.safeParse({ title: title.value });
  if (!parsed.success) {
    error.value = 'Bitte gib einen Titel ein.';
    return;
  }

  loading.value = true;
  error.value = '';
  try {
    todos.value.unshift(await api.todos.create(parsed.data));
    title.value = '';
  } catch (cause) {
    report(cause);
  } finally {
    loading.value = false;
  }
}

async function toggle(todo: Todo) {
  try {
    const updated = await api.todos.update(todo.id, {
      completed: !todo.completed,
    });
    const index = todos.value.findIndex((item) => item.id === todo.id);
    if (index !== -1) todos.value[index] = updated;
  } catch (cause) {
    report(cause);
  }
}

async function remove(todo: Todo) {
  try {
    await api.todos.remove(todo.id);
    todos.value = todos.value.filter((item) => item.id !== todo.id);
  } catch (cause) {
    report(cause);
  }
}

async function logout() {
  await signOut();
  await router.push('/login');
}

onMounted(loadTodos);
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-12">
    <Card class="w-full shadow-lg">
      <template #title>
        <div class="flex items-center justify-between gap-4">
          <span>Vue Fastify Starter</span>
          <Button
            label="Abmelden"
            severity="secondary"
            size="small"
            text
            @click="logout"
          />
        </div>
      </template>
      <template #subtitle>
        Angemeldet als {{ session.data?.user.email ?? '…' }}
      </template>
      <template #content>
        <form class="mb-6 flex gap-2" @submit.prevent="addTodo">
          <InputText
            v-model="title"
            class="min-w-0 flex-1"
            placeholder="Was steht an?"
            aria-label="Neues Todo"
          />
          <Button type="submit" label="Hinzufügen" :loading="loading" />
        </form>

        <Message v-if="error" severity="error" class="mb-4">
          {{ error }}
        </Message>

        <ul v-if="todos.length" class="divide-y divide-slate-200">
          <li
            v-for="todo in todos"
            :key="todo.id"
            class="flex items-center gap-3 py-3"
          >
            <Checkbox
              :model-value="todo.completed"
              binary
              :aria-label="`${todo.title} abhaken`"
              @update:model-value="toggle(todo)"
            />
            <span
              class="flex-1"
              :class="todo.completed ? 'text-slate-400 line-through' : ''"
            >
              {{ todo.title }}
            </span>
            <Button
              icon="pi pi-trash"
              severity="danger"
              text
              rounded
              :aria-label="`${todo.title} löschen`"
              @click="remove(todo)"
            />
          </li>
        </ul>
        <p v-else class="text-slate-500">
          Noch keine Todos – ein erstaunlich ruhiger Tag.
        </p>
      </template>
    </Card>
  </main>
</template>
