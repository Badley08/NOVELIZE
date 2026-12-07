<script setup>
import { ref } from 'vue'
import { Check, FileText } from '@lucide/vue'
import BookCard from '../components/BookCard.vue'
import EmptyLibrary from '../components/EmptyLibrary.vue'
import LibrarySectionNav from '../components/LibrarySectionNav.vue'
import LibraryToolbar from '../components/LibraryToolbar.vue'
import ReadingDashboard from '../components/ReadingDashboard.vue'
import { library } from '../js/services/library'
import { useLibrarySection } from '../js/composables/useLibrarySection'

const fileInput = ref(null)
const {
  route, router, search, sortByTitle, importing, duplicateDialog, section, folderFormat, formats, visibleBooks,
  importFiles, confirmDuplicateImport, cancelDuplicateImport, toggleFavorite, deleteImportedBook, openBook,
} = useLibrarySection()
</script>

<template>
  <section class="library-page">
    <header class="page-heading">
      <div>
        <h1>{{ section.title }}</h1>
        <p class="page-description">{{ section.description }}</p>
      </div>
      <button v-if="library.books.length" class="button button-primary import-top-button" data-tour="import" :disabled="importing" @click="fileInput?.click()">
        <FileText :size="17" />{{ importing ? 'Import en cours…' : 'Importer un livre' }}
      </button>
      <input ref="fileInput" class="visually-hidden" type="file" accept=".epub,.pdf,.docx,.txt,.md,.markdown,.cbz" multiple aria-label="Choisir les livres à importer" @change="importFiles">
    </header>

    <LibrarySectionNav />
    <ReadingDashboard v-if="library.ready && library.books.length" />

    <nav v-if="route.name === 'folders' && formats.length" class="format-filter" aria-label="Filtrer par format">
      <RouterLink :to="{ name: 'folders' }" class="filter-chip" :class="{ active: !folderFormat }">Tous</RouterLink>
      <RouterLink v-for="format in formats" :key="format" :to="{ name: 'folders', query: { format } }" class="filter-chip" :class="{ active: format === folderFormat }">{{ format }}</RouterLink>
    </nav>

    <LibraryToolbar
      v-if="library.ready && library.books.length"
      :count="visibleBooks.length"
      :model-value="search"
      :sort-by-title="sortByTitle"
      @update:model-value="search = $event"
      @toggle-sort="sortByTitle = !sortByTitle"
    />

    <div v-if="!library.ready" class="loading-state" role="status"><span class="loading-spinner"></span> Ouverture de votre bibliothèque locale…</div>
    <EmptyLibrary v-else-if="!library.books.length" :importing="importing" @import="fileInput?.click()" />
    <div v-else-if="!visibleBooks.length" class="empty-filter">
      <div class="empty-filter-icon"><Check :size="25" /></div>
      <h2>{{ search ? 'Aucun résultat' : 'Rien ici pour le moment' }}</h2>
      <p>{{ search ? 'Essayez un autre titre ou nom d’auteur.' : 'Importez un livre ou modifiez vos filtres pour le retrouver ici.' }}</p>
      <button v-if="search" class="button button-quiet" @click="search = ''">Effacer la recherche</button>
      <button v-else class="button button-quiet" @click="router.push('/')">Voir ma bibliothèque</button>
    </div>
    <div v-else class="book-grid">
      <BookCard
        v-for="(book, index) in visibleBooks"
        :key="book.id"
        :book="book"
        :index="index"
        :show-bookmarks="route.name === 'bookmarks'"
        @open="openBook"
        @favorite="toggleFavorite"
        @delete="deleteImportedBook"
      />
    </div>

    <section v-if="library.books.length" class="privacy-banner">
      <span class="privacy-banner-mark"><Check :size="17" /></span>
      <div><strong>Vos livres ne quittent pas votre appareil.</strong><span>Novelize lit vos fichiers localement et ne fournit aucun catalogue de livres.</span></div>
    </section>
    <div v-if="duplicateDialog.open" class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md" @click.self="cancelDuplicateImport">
      <div class="glass-panel liquid-refract w-full max-w-md rounded-3xl p-6 text-white shadow-2xl">
        <h3 class="text-base font-bold">Fichier déjà importé</h3>
        <p class="mt-2 text-xs leading-relaxed text-white/80">
          Le livre <strong>« {{ duplicateDialog.names.join(', ') }} »</strong> est déjà présent dans votre bibliothèque. Êtes-vous sûr de vouloir l’importer à nouveau ?
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button class="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold hover:bg-white/20" @click="cancelDuplicateImport">Annuler</button>
          <button class="rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500" @click="confirmDuplicateImport">Importer quand même</button>
        </div>
      </div>
    </div>
  </section>
</template>
