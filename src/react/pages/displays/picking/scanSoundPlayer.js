import { Platform } from 'react-native'

import { buildBeepDataUri } from './scanSound'

// Plays the generated beeps (ui-ppc#94). expo-audio is already in the app (order alert sound); a failure
// to play never breaks the scan.
const players = {}

export const playScanSound = kind => {
  if (!kind) return
  try {
    if (Platform.OS === 'web') {
      if (typeof Audio === 'function') {
        const audio = new Audio(buildBeepDataUri(kind))
        void audio.play().catch(() => {})
      }
      return
    }
    // eslint-disable-next-line global-require
    const { createAudioPlayer } = require('expo-audio')
    if (!players[kind]) players[kind] = createAudioPlayer({ uri: buildBeepDataUri(kind) })
    const player = players[kind]
    if (typeof player.seekTo === 'function') void Promise.resolve(player.seekTo(0)).catch(() => {})
    player.play()
  } catch {
    // Silent: the scan itself already worked or failed on screen.
  }
}
