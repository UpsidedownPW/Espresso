import { useEffect, useRef, useState } from 'react'
import { Volume2, Square } from 'lucide-react'

interface AudioSpeakControlProps {
  text: string | null
  voice?: string
}

const SPEECH_SUPPORTED = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Real (not mocked) text-to-speech via the browser's built-in speechSynthesis
 * API — free, no key, no network call. Music generation has no free
 * equivalent, so the 'music' voice option is explained rather than faked. */
export function AudioSpeakControl({ text, voice }: AudioSpeakControlProps) {
  const [speaking, setSpeaking] = useState(false)
  const speakingRef = useRef(false)
  speakingRef.current = speaking

  useEffect(() => {
    // speechSynthesis is a single global queue shared by every node — only
    // cancel on unmount if this instance was the one actually speaking.
    return () => {
      if (speakingRef.current) window.speechSynthesis.cancel()
    }
  }, [])

  if (!SPEECH_SUPPORTED) {
    return (
      <p className="rounded-md border border-dashed border-border/60 px-2 py-1.5 text-[10px] text-muted-foreground">
        Speech synthesis isn't supported in this browser.
      </p>
    )
  }

  if (voice === 'music') {
    return (
      <p className="rounded-md border border-dashed border-border/60 px-2 py-1.5 text-[10px] text-muted-foreground">
        Music generation isn't available via free browser TTS — pick Narrator
        or Conversational for real speech.
      </p>
    )
  }

  function handleClick() {
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    if (!text) return
    const utterance = new SpeechSynthesisUtterance(text)
    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) {
      utterance.voice = voice === 'conversational' && voices.length > 1 ? voices[1] : voices[0]
    }
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    window.speechSynthesis.speak(utterance)
    setSpeaking(true)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!speaking && !text}
      className="nodrag flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-1.5 text-[11px] font-medium transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
    >
      {speaking ? <Square className="size-3" /> : <Volume2 className="size-3" />}
      {speaking ? 'Stop' : text ? 'Speak (browser TTS)' : 'Wire a Prompt to speak'}
    </button>
  )
}
