// ============================================
// useSpeechRecognition — Web Speech API Hook
// Browser-native speech-to-text with state management
// ============================================
import { useState, useCallback, useRef, useEffect } from "react";

export interface SpeechRecognitionResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
}

interface UseSpeechRecognitionOptions {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (result: SpeechRecognitionResult) => void;
  onEnd?: (finalTranscript: string) => void;
  onError?: (error: string) => void;
}

interface SpeechRecognitionState {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  interimTranscript: string;
  confidence: number;
  error: string | null;
}

// Extend Window for Web Speech API types
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message: string;
}

export function useSpeechRecognition(options: UseSpeechRecognitionOptions = {}) {
  const {
    language = "en-IN",
    continuous = true,
    interimResults = true,
    onResult,
    onEnd,
    onError,
  } = options;

  const onResultRef = useRef(onResult);
  const onEndRef = useRef(onEnd);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const [state, setState] = useState<SpeechRecognitionState>({
    isListening: false,
    isSupported: typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window),
    transcript: "",
    interimTranscript: "",
    confidence: 0,
    error: null,
  });

  const recognitionRef = useRef<any>(null);
  const fullTranscriptRef = useRef("");

  // Initialize recognition engine
  const getRecognition = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    if (recognitionRef.current) {
      recognitionRef.current.lang = language;
      return recognitionRef.current;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      let final = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript;
        const conf = result[0].confidence;

        if (result.isFinal) {
          final += text;
          fullTranscriptRef.current += text + " ";
          onResultRef.current?.({ transcript: text, confidence: conf, isFinal: true });
        } else {
          interim += text;
          onResultRef.current?.({ transcript: text, confidence: conf, isFinal: false });
        }
      }

      setState((prev) => ({
        ...prev,
        transcript: fullTranscriptRef.current.trim(),
        interimTranscript: interim,
        confidence: event.results[event.results.length - 1]?.[0]?.confidence ?? prev.confidence,
      }));
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      const errorMsg = event.error === "no-speech"
        ? "No speech detected. Try again."
        : event.error === "not-allowed"
          ? "Microphone access denied."
          : `Speech error: ${event.error}`;

      setState((prev) => ({ ...prev, error: errorMsg, isListening: false }));
      onErrorRef.current?.(errorMsg);
    };

    recognition.onend = () => {
      setState((prev) => ({ ...prev, isListening: false }));
      onEndRef.current?.(fullTranscriptRef.current.trim());
    };

    recognitionRef.current = recognition;
    return recognition;
  }, [language, continuous, interimResults]);

  const startListening = useCallback(() => {
    const recognition = getRecognition();
    if (!recognition) {
      setState((prev) => ({ ...prev, error: "Speech recognition not supported" }));
      return;
    }

    fullTranscriptRef.current = "";
    setState((prev) => ({
      ...prev,
      isListening: true,
      transcript: "",
      interimTranscript: "",
      error: null,
      confidence: 0,
    }));

    try {
      recognition.start();
    } catch (e) {
      // Already started — restart
      recognition.stop();
      setTimeout(() => recognition.start(), 100);
    }
  }, [getRecognition]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setState((prev) => ({ ...prev, isListening: false }));
  }, []);

  const resetTranscript = useCallback(() => {
    fullTranscriptRef.current = "";
    setState((prev) => ({
      ...prev,
      transcript: "",
      interimTranscript: "",
      confidence: 0,
      error: null,
    }));
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
    };
  }, []);

  return {
    ...state,
    startListening,
    stopListening,
    resetTranscript,
  };
}
