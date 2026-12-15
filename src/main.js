import './assets/main.css'
import AppIcon from '@/components/icons/RefreshIcon.vue'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import router from './router'

import App from './App.vue'

const app = createApp(App)

// Global icons
app.component('icon', AppIcon)

app.use(createPinia())
app.use(router)

app.mount('#app')
