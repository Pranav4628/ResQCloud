/**
 * VoiceInputButton
 *
 * Microphone button that starts/stops live speech-to-text transcription.
 * When the user stops recording, the transcribed text is passed to the
 * parent via the `onTranscript` callback so it can be appended to the
 * description field.
 *
 * Renders nothing if the browser does not support the Web Speech API
 * (e.g. Firefox), so the form degrades gracefully to manual typing.
 *
 * Props:
 *   onTranscript(text: string)  Called when user stops recording.
 *   language (string)           BCP 47 language tag, default 'en-US'.
 *   isDisabled (bool)           Disable the button (e.g. during submit).
 */
import React from 'react'
import { useSpeechRecognition } from '../hooks/useSpeechRecognition'

export function VoiceInputButton({ onTranscript, language = 'en-US', isDisabled = false }) {
  const {
    transcript,
    interimText,
    isListening,
    isSupported,
    startListening,
    stopListening,
    error,
  } = useSpeechRecognition(language)

  // Don't render anything on unsupported browsers
  if (!isSupported) return null

  const handleStop = () => {
    stopListening()
    const finalText = transcript.trim()
    if (finalText) {
      onTranscript(finalText)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      {!isListening ? (
        // ── Idle: show mic button ──
        <button
          type="button"
          onClick={startListening}
          disabled={isDisabled}
          title="Click to start voice input"
          className="flex items-center gap-1.5 rounded-lg border border-ops-700 bg-white px-3 py-1.5 text-xs font-semibold text-ops-800 shadow-sm hover:bg-ops-50 disabled:cursor-not-allowed disabled:opacity-50 transition"
        >
          {/* Microphone SVG icon */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 1a4 4 0 0 1 4 4v7a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm-1 16.93A8.001 8.001 0 0 1 4 10H2a10 10 0 0 0 9 9.95V22h2v-2.05A10 10 0 0 0 22 10h-2a8 8 0 0 1-7 7.93V17.93z" />
          </svg>
          Voice Input
        </button>
      ) : (
        // ── Recording: show stop button + live indicator ──
        <div className="flex flex-col items-end gap-1.5 w-full">
          <button
            type="button"
            onClick={handleStop}
            title="Click to stop recording"
            className="flex items-center gap-1.5 rounded-lg border border-red-500 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 shadow-sm hover:bg-red-100 transition"
          >
            {/* Pulsing red dot */}
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
            </span>
            Stop Recording
          </button>

          {/* Live partial transcription preview */}
          {(transcript || interimText) && (
            <p className="w-full rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600 italic border border-slate-200">
              <span className="not-italic font-medium text-slate-500">Hearing: </span>
              {transcript}
              {interimText && (
                <span className="text-slate-400"> {interimText}</span>
              )}
            </p>
          )}
        </div>
      )}

      {/* Error message */}
      {error && (
        <p className="w-full rounded-md bg-red-50 px-3 py-2 text-xs text-red-700 border border-red-200">
          {error}
        </p>
      )}
    </div>
  )
}
