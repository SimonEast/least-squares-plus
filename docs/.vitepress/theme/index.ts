import type { Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import DocsVisual from './components/DocsVisual.vue';
import PlaygroundApp from './components/PlaygroundApp.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('DocsVisual', DocsVisual);
    app.component('PlaygroundApp', PlaygroundApp);
  },
} satisfies Theme;
