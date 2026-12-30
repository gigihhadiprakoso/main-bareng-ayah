import { useCallback, useEffect, useRef, useState } from "react";
import { instructions, reactions, type Cue } from "../data/narration";

const lines = { ...instructions, ...reactions };
const files = import.meta.glob<string>("../audio/*.{wav,mp3,m4a}", {
  eager: true, query: "?url", import: "default"
});
const recordings = new Map(Object.entries(files).map(([path, url]) => [
  path.split("/").pop()!.split(".")[0], url
]));

// Cache juga permintaan yang masih berjalan saat tombol ulangi ditekan.
const clips = new Map<string, Promise<AudioBuffer>>();
function loadClip(ctx: AudioContext, url: string) {
  const existing = clips.get(url);
  if (existing) return existing;
  const pending = fetch(url, { signal: AbortSignal.timeout?.(3500) })
    .then(response => {
      if (!response.ok) throw new Error("Rekaman tidak tersedia");
      return response.arrayBuffer();
    })
    .then(bytes => ctx.decodeAudioData(bytes))
    .catch(error => {
      clips.delete(url);
      throw error;
    });
  clips.set(url, pending);
  return pending;
}

export function useSpeech() {
  const [enabled, setEnabled] = useState(() => localStorage.getItem("main-ayah-sound") !== "off");
  const context = useRef<AudioContext | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  const stop = useCallback(() => cancel.current?.(), []);

  // Buka audio dalam klik pengguna, sebelum menunggu izin kamera di ponsel.
  const prepare = useCallback(() => {
    if (!enabled || !recordings.size || !window.AudioContext) return;
    try {
      context.current ??= new AudioContext();
      if (context.current.state !== "running") void context.current.resume().catch(() => {});
    } catch {
      context.current = null;
    }
  }, [enabled]);

  useEffect(() => {
    localStorage.setItem("main-ayah-sound", enabled ? "on" : "off");
    if (!enabled) stop();
  }, [enabled, stop]);

  useEffect(() => () => {
    stop();
    void context.current?.close();
    context.current = null;
  }, [stop]);

  const speak = useCallback(async (cue: Cue) => {
    stop();
    if (!enabled) return;
    prepare();
    const ctx = context.current;
    const url = recordings.get(cue);
    return new Promise<void>(resolve => {
      let source: AudioBufferSourceNode | undefined;
      let player: HTMLAudioElement | undefined;
      let utterance: SpeechSynthesisUtterance | undefined;
      const finish = () => {
        if (cancel.current !== finish) return;
        cancel.current = null;
        window.clearTimeout(timeout);
        if (source) {
          source.onended = null;
          source.stop();
        }
        if (player) {
          player.onended = null;
          player.pause();
        }
        if (utterance) window.speechSynthesis.cancel();
        resolve();
      };
      cancel.current = finish;
      const timeout = window.setTimeout(finish, 9000);

      const fallback = () => {
        if (cancel.current !== finish) return;
        if (!window.speechSynthesis) return finish();
        utterance = new SpeechSynthesisUtterance(lines[cue]);
        utterance.lang = "id-ID";
        const voices = window.speechSynthesis.getVoices().filter(v => /^id([-_]|$)/i.test(v.lang));
        utterance.voice = voices.find(v => /natural|neural|enhanced|siri/i.test(v.name)) ?? voices[0] ?? null;
        if (cue === "help" || cue === "eyes" || cue === "hands_to_chest" || cue === "self_hug") {
          utterance.rate = 0.9;
        }
        utterance.onend = utterance.onerror = finish;
        window.speechSynthesis.speak(utterance);
      };
      if (!url) return fallback();
      // Pertahankan suara narator jika Web Audio tidak tersedia di perangkat.
      const playFile = () => {
        if (cancel.current !== finish) return;
        player = new Audio(url);
        player.onended = finish;
        player.play().catch(fallback);
      };
      if (!ctx) return playFile();
      loadClip(ctx, url)
        .then(buffer => {
          if (cancel.current !== finish) return;
          if (ctx.state !== "running") return playFile();
          const clip = ctx.createBufferSource();
          clip.buffer = buffer;
          clip.connect(ctx.destination);
          clip.onended = finish;
          clip.start();
          source = clip;
        })
        .catch(playFile);
    });
  }, [enabled, prepare, stop]);

  return { enabled, setEnabled, speak, stop, prepare,
    voiceName: recordings.size ? "Narator perempuan" : "Suara perangkat" };
}
