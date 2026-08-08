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
  <div class="min-h-screen bg-[#f4f5f1]">
    <header class="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div
        class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6"
      >
        <div class="flex items-center gap-3">
          <span class="brand-mark">VF</span>
          <div>
            <span class="block font-semibold tracking-tight text-slate-950"
              >Vue Fastify</span
            >
            <span
              class="technical-label hidden text-[0.6rem] text-slate-400 sm:block"
              >Starter workspace</span
            >
          </div>
        </div>
        <div class="flex items-center gap-2">
          <span
            class="hidden max-w-64 truncate text-sm text-slate-500 sm:block"
          >
            {{ session.data?.user.email ?? '…' }}
          </span>
          <Button
            icon="pi pi-sign-out"
            label="Abmelden"
            severity="secondary"
            size="small"
            text
            @click="logout"
          />
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <section
        class="blueprint-grid relative mb-6 overflow-hidden rounded-3xl bg-[#263ff2] px-6 py-9 text-white sm:px-10 sm:py-12"
      >
        <div class="relative z-10 max-w-xl">
          <p class="technical-label mb-4 text-[#c9f55d]">// Your workspace</p>
          <h1 class="text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            Was steht heute an?
          </h1>
          <p class="mt-4 max-w-lg leading-7 text-indigo-100">
            Ideen rein, Aufgaben abhaken, weiterbauen. Der Rest bleibt bewusst
            aus dem Weg.
          </p>
        </div>
        <div
          class="absolute top-7 right-8 hidden items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 font-mono text-xs text-indigo-100 sm:flex"
        >
          <span class="size-2 rounded-full bg-[#c9f55d]" />
          WORKSPACE ACTIVE
        </div>
        <span
          class="absolute -right-5 -bottom-20 font-mono text-[11rem] leading-none font-bold text-white/5"
          aria-hidden="true"
          >VF</span
        >
      </section>

      <Card
        class="workbench-card w-full border border-slate-200 shadow-xl shadow-slate-300/30"
      >
        <template #title>
          <div class="flex items-center justify-between gap-4">
            <div>
              <p class="technical-label mb-1 text-[#3448f5]">// Queue</p>
              <span class="text-xl font-semibold tracking-tight text-slate-950"
                >Meine Aufgaben</span
              >
            </div>
            <span
              class="rounded-full bg-[#eef2ff] px-3 py-1.5 font-mono text-xs font-semibold text-[#2938d1]"
            >
              {{ todos.length }}
              {{ todos.length === 1 ? 'Aufgabe' : 'Aufgaben' }}
            </span>
          </div>
        </template>
        <template #content>
          <form
            class="mb-7 flex flex-col gap-3 rounded-2xl bg-slate-50 p-3 sm:flex-row"
            @submit.prevent="addTodo"
          >
            <InputText
              v-model="title"
              class="min-w-0 flex-1 border-transparent! bg-white! shadow-sm"
              placeholder="Was steht an?"
              aria-label="Neues Todo"
            />
            <Button
              type="submit"
              label="Hinzufügen"
              icon="pi pi-plus"
              :loading="loading"
            />
          </form>

          <Message v-if="error" severity="error" class="mb-4">
            {{ error }}
          </Message>

          <ul v-if="todos.length" class="space-y-2">
            <li
              v-for="todo in todos"
              :key="todo.id"
              class="todo-row group flex items-center gap-3 rounded-xl border border-transparent px-3 py-3 transition-colors hover:border-slate-200 hover:bg-slate-50"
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
                class="opacity-60 transition-opacity group-hover:opacity-100"
                :aria-label="`${todo.title} löschen`"
                @click="remove(todo)"
              />
            </li>
          </ul>
          <div
            v-else
            class="paper-grid rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-14 text-center"
          >
            <span
              class="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-[#3448f5] text-white shadow-lg shadow-indigo-200"
            >
              <i class="pi pi-check" aria-hidden="true" />
            </span>
            <p class="font-medium text-slate-700">Alles erledigt</p>
            <p class="mt-1 text-sm text-slate-500">
              Füge oben deine erste Aufgabe hinzu.
            </p>
          </div>
        </template>
      </Card>
    </main>
  </div>
</template>
