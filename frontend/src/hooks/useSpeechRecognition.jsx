/**
 * useSpeechRecognition
 *
 * Custom React hook that wraps the browser's Web Speech API
 * (SpeechRecognition / webkitSpeechRecognition). Handles continuous
 * real-time transcription, interim results while speaking, and
 * graceful degradation when the API is not available (Firefox, older
 * browsers).
 *
 * @param {string} language  BCP 47 language tag, e.g. 'en-US', 'hi-IN'.
 *                           Defaults to 'en-US'.
 */
import { useState, useEffect, useRef, useCallback } from 'react'

export function useSpeechRecognition(language = 'en-US') {
  const [transcript, setTranscript] = useState('')
  const [interimText, setInterimText] = useState('')   // live partial text while speaking
  const [isListening, setIsListening] = useState(false)
  const [error, setError] = useState(null)

  // Detect browser support once — avoids repeated property lookups
  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null
  const isSupported = !!SpeechRecognitionAPI

  const recognitionRef = useRef(null)
  // Track whether the stop was deliberate (user clicked Stop) vs.
  // automatic (browser ended the session on its own). An automatic
  // end without deliberate stop means we should restart to keep
  // the session alive while the user is still recording.
  const deliberateStopRef = useRef(false)

  useEffect(() => {
    if (!isSupported) return

    const rec = new SpeechRecognitionAPI()
    rec.continuous = true       // Keep listening until explicitly stopped
    rec.interimResults = true   // Fire events for partial results too
    rec.lang = language

    rec.onresult = (event) => {
      let finalChunk = ''
      let interimChunk = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const piece = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalChunk += piece
        } else {
          interimChunk += piece
        }
      }

      // Append confirmed final text to the cumulative transcript
      if (finalChunk) {
        setTranscript((prev) => {
          const spacer = prev && !prev.endsWith(' ') ? ' ' : ''
          return prev + spacer + finalChunk
        })
      }
      // Show live partial text while the user is still speaking
      setInterimText(interimChunk)
    }

    rec.onerror = (event) => {
      // 'no-speech' is a common non-critical event (brief silence) — ignore
      if (event.error === 'no-speech') return

      const errorMessages = {
        'not-allowed':       'Microphone access denied. Please enable microphone permissions in your browser settings.',
        'audio-capture':     'No microphone found. Please connect a microphone and try again.',
        'network':           'Network error during speech recognition. Please check your connection.',
        'aborted':           'Recording was aborted.',
        'service-not-allowed': 'Speech recognition service is not allowed in this context.',
      }
      setError(errorMessages[event.error] || `Speech recognition error: ${event.error}`)
      setIsListening(false)
      setInterimText('')
    }

    rec.onend = () => {
      setInterimText('')
      // If the browser ended the session on its own while the user
      // still wants to record, restart it transparently.
      if (!deliberateStopRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start()
        } catch {
          // start() may throw if called too quickly — safe to ignore
          setIsListening(false)
        }
      } else {
        setIsListening(false)
      }
    }

    recognitionRef.current = rec

    return () => {
      deliberateStopRef.current = true
      rec.stop()
      recognitionRef.current = null
    }
    // Re-initialise if language changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSupported, language])

  const startListening = useCallback(() => {
    if (!isSupported || !recognitionRef.current) return
    setError(null)
    setTranscript('')
    setInterimText('')
    deliberateStopRef.current = false
    try {
      recognitionRef.current.start()
      setIsListening(true)
    } catch (err) {
      // Throws DOMException if already started — safe to ignore
      setIsListening(true)
    }
  }, [isSupported])

  const stopListening = useCallback(() => {
    if (!recognitionRef.current) return
    deliberateStopRef.current = true
    recognitionRef.current.stop()
    setIsListening(false)
    setInterimText('')
  }, [])

  const resetTranscript = useCallback(() => {
    setTranscript('')
    setInterimText('')
  }, [])

  return {
    transcript,       // Confirmed, final transcription text
    interimText,      // Live partial text while user is speaking
    isListening,      // True while recording
    isSupported,      // False on Firefox / unsupported browsers
    startListening,
    stopListening,
    resetTranscript,
    error,
  }
}
