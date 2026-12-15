/**
 * Z-272 · entrada de voz sem serviço.
 *
 * Usa a Web Speech API do próprio navegador; nada do áudio sai do aparelho e o
 * texto final cai no campo editável, onde a pessoa corrige antes de enviar.
 * Onde o navegador não suporta (Firefox, Safari) o botão simplesmente não
 * aparece — sem erro, sem aviso.
 */
import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike { transcript: string }
interface SpeechRecognitionResultLike { isFinal: boolean; 0?: SpeechRecognitionAlternativeLike }
interface SpeechRecognitionEventLike { resultIndex: number; results: { length: number; [index: number]: SpeechRecognitionResultLike } }
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechCtor = new () => SpeechRecognitionLike;

function recognitionCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const scope = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

export function voiceInputSupported(): boolean {
  return recognitionCtor() !== null;
}

export interface VoiceInputProps {
  /** Recebe o trecho reconhecido; a página concatena no texto atual. */
  onTranscript: (text: string) => void;
}

export default function VoiceInput({ onTranscript }: VoiceInputProps) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const supported = voiceInputSupported();

  useEffect(() => () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
  }, []);

  if (!supported) return null;

  const stop = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
  };

  const start = () => {
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const recognition = new Ctor();
    recognition.lang = 'pt-BR';
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      let final = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result?.isFinal && typeof result[0]?.transcript === 'string') final += result[0].transcript;
      }
      const text = final.trim();
      if (text) onTranscript(text);
    };
    recognition.onerror = () => { setListening(false); recognitionRef.current = null; };
    recognition.onend = () => { setListening(false); recognitionRef.current = null; };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      className="idea-ai__voice"
      aria-pressed={listening}
      onClick={listening ? stop : start}
    >
      {listening ? <Square size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
      {listening ? 'Parar de falar' : 'Falar em vez de digitar'}
    </button>
  );
}
