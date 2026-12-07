import { preferences } from '../services/preferences'

let audioCtx = null

export function playPageTurnSound() {
  if (!preferences.pageTurnSound) return
  if (typeof window === 'undefined') return
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return

  try {
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') void audioCtx.resume()

    const duration = 0.16
    const sampleRate = audioCtx.sampleRate
    const bufferSize = Math.floor(sampleRate * duration)
    const buffer = audioCtx.createBuffer(1, bufferSize, sampleRate)
    const data = buffer.getChannelData(0)

    for (let i = 0; i < bufferSize; i += 1) {
      const progress = i / bufferSize
      const envelope = Math.sin(progress * Math.PI) * (1 - progress * 0.45)
      data[i] = (Math.random() * 2 - 1) * envelope * 0.25
    }

    const source = audioCtx.createBufferSource()
    source.buffer = buffer

    const filter = audioCtx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1600, audioCtx.currentTime)
    filter.frequency.exponentialRampToValueAtTime(750, audioCtx.currentTime + duration)
    filter.Q.value = 0.9

    const gain = audioCtx.createGain()
    gain.gain.setValueAtTime(0.32, audioCtx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(audioCtx.destination)
    source.start()
  } catch {
    // Ignore audio context autoplay restrictions
  }
}
