import { preferences } from './preferences'

export function isMotionEnabled() {
  return preferences.animations && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
