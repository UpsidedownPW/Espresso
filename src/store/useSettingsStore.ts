import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SettingsState {
  geminiApiKey: string
  anthropicApiKey: string
  openaiApiKey: string
  setGeminiApiKey: (key: string) => void
  setAnthropicApiKey: (key: string) => void
  setOpenaiApiKey: (key: string) => void
}

// Client-only storage for user-supplied API keys — there's no backend, so
// this is the only place a key can live. Persisted to localStorage, which
// means anyone with access to this browser profile/devtools can read it.
// Deliberately per-browser rather than shared/committed: whoever runs this
// app locally plugs in whichever provider key they personally have access
// to, independent of anyone else. Fine for a personal/local tool with a
// free-tier or low-stakes key; never use a production-scoped key here.
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      geminiApiKey: '',
      anthropicApiKey: '',
      openaiApiKey: '',
      setGeminiApiKey: (key) => set({ geminiApiKey: key }),
      setAnthropicApiKey: (key) => set({ anthropicApiKey: key }),
      setOpenaiApiKey: (key) => set({ openaiApiKey: key }),
    }),
    { name: 'espresso-settings' },
  ),
)
