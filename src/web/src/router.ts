import { createRouter, createWebHistory } from 'vue-router';

import { authClient } from './lib/auth';
import LoginView from './views/LoginView.vue';
import RegisterView from './views/RegisterView.vue';
import TodosView from './views/TodosView.vue';

declare module 'vue-router' {
  interface RouteMeta {
    /** Routes are protected by default; opt out with `public: true`. */
    public?: boolean;
  }
}

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'todos', component: TodosView },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { public: true },
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterView,
      meta: { public: true },
    },
  ],
});

router.beforeEach(async (to) => {
  const { data: session } = await authClient.getSession();

  if (!to.meta.public && !session) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  // Nothing to do on the auth pages once a session exists.
  if (to.meta.public && session) {
    return { name: 'todos' };
  }

  return true;
});
