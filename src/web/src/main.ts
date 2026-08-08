import Aura from '@primeuix/themes/aura';
import { definePreset } from '@primeuix/themes';
import 'primeicons/primeicons.css';
import PrimeVue from 'primevue/config';
import { createApp } from 'vue';

import App from './App.vue';
import { router } from './router';
import './style.css';

const StarterPreset = definePreset(Aura, {
  primitive: {
    borderRadius: { md: '8px', lg: '10px', xl: '14px' },
  },
  semantic: {
    primary: {
      50: '#eef2ff',
      100: '#dfe5ff',
      200: '#c5ceff',
      300: '#9eabff',
      400: '#7182ff',
      500: '#4c5fff',
      600: '#3448f5',
      700: '#2938d1',
      800: '#2632a9',
      900: '#252f85',
      950: '#171b4d',
    },
    formField: { borderRadius: '{border.radius.lg}' },
    content: { borderRadius: '{border.radius.xl}' },
  },
});

createApp(App)
  .use(router)
  .use(PrimeVue, {
    theme: {
      preset: StarterPreset,
      options: { darkModeSelector: false },
    },
  })
  .mount('#app');
