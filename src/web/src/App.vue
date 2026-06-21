<script setup lang="ts">
import {
  createTodoSchema,
  todoListSchema,
  todoSchema,
} from '@vue-fastify-starter/shared';
import type { Todo } from '@vue-fastify-starter/shared';
import Button from 'primevue/button';
import Card from 'primevue/card';
import InputText from 'primevue/inputtext';
import Message from 'primevue/message';
import { onMounted, ref } from 'vue';

const todos = ref<Todo[]>([]);
const title = ref('');
const loading = ref(false);
const error = ref('');

async function loadTodos() {
  error.value = '';
  try {
    const response = await fetch('/api/todos');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    todos.value = todoListSchema.parse(await response.json());
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Unbekannter Fehler';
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
    const response = await fetch('/api/todos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    todos.value.unshift(todoSchema.parse(await response.json()));
    title.value = '';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Unbekannter Fehler';
  } finally {
    loading.value = false;
  }
}

onMounted(loadTodos);
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-12">
    <Card class="w-full shadow-lg">
      <template #title>Vue Fastify Starter</template>
      <template #subtitle>Vue + Fastify + gemeinsame Zod-DTOs</template>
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

        <Message v-if="error" severity="error" class="mb-4">{{
          error
        }}</Message>

        <ul v-if="todos.length" class="divide-y divide-slate-200">
          <li v-for="todo in todos" :key="todo.id" class="py-3">
            {{ todo.title }}
          </li>
        </ul>
        <p v-else class="text-slate-500">
          Noch keine Todos – ein erstaunlich ruhiger Tag.
        </p>
      </template>
    </Card>
  </main>
</template>
