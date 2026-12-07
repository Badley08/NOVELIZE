import { createRouter, createWebHistory } from 'vue-router'
import LibraryView from '../../views/LibraryView.vue'
import ReaderView from '../../views/ReaderView.vue'
import SettingsView from '../../views/SettingsView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'library', component: LibraryView },
    { path: '/folders', name: 'folders', component: LibraryView },
    { path: '/recent', name: 'recent', component: LibraryView },
    { path: '/favorites', name: 'favorites', component: LibraryView },
    { path: '/bookmarks', name: 'bookmarks', component: LibraryView },
    { path: '/reader/:id', name: 'reader', component: ReaderView },
    { path: '/settings/:section?', name: 'settings', component: SettingsView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
