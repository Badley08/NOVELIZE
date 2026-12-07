import { FolderSearch, Library } from '@lucide/vue'

export const navigation = [
  { label: 'Bibliothèque', to: '/', icon: Library, routes: ['library'] },
  { label: 'Explorer', to: '/folders', icon: FolderSearch, routes: ['folders', 'recent', 'favorites', 'bookmarks'] },
]
