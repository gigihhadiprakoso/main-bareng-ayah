import { useCallback, useEffect, useMemo, useState } from "react";

function chooseWarmIndonesianVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const indonesianVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith("id"));
  const candidates = indonesianVoices.length ? indonesianVoices : voices;
  if (!candidates.length) return null;

  const score = (voice: SpeechSynthesisVoice) => {
    const name = voice.name.toLowerCase();
    let value = voice.lang.toLowerCase().startsWith("id") ? 100 : 0;
    if (/(siri|natural|neural|enhanced)/.test(name)) value += 40;
    if (/(google|microsoft|apple)/.test(name)) value += 20;
    if (voice.localService) value += 4;
    return value;
  };

  return [...candidates].sort((left, right) => score(right) - score(left))[0];
}

export function useSpeech() {
  const [enabled, setEnabled] = useState(() => localStorage.getItem("main-ayah-sound") !== "off");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const updateVoices = () => setVoices(window.speechSynthesis?.getVoices() ?? []);
    updateVoices();
    window.speechSynthesis?.addEventListener("voiceschanged", updateVoices);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", updateVoices);
  }, []);

  const selectedVoice = useMemo(() => chooseWarmIndonesianVoice(voices), [voices]);

  useEffect(() => {
    localStorage.setItem("main-ayah-sound", enabled ? "on" : "off");
  }, [enabled]);

  const speak = useCallback(
    (message: string, mood: "invite" | "celebrate" | "gentle" = "invite") => {
      if (!enabled || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const spokenMessage = mood === "invite" ? `Yuk, ${message}` : message;
      const utterance = new SpeechSynthesisUtterance(spokenMessage);
      utterance.lang = "id-ID";
      utterance.voice = selectedVoice;
      utterance.volume = 1;
      utterance.rate = mood === "celebrate" ? 0.98 : mood === "gentle" ? 0.84 : 0.91;
      utterance.pitch = mood === "celebrate" ? 1.22 : mood === "gentle" ? 0.95 : 1.08;
      window.speechSynthesis.speak(utterance);
    },
    [enabled, selectedVoice]
  );

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  return { enabled, setEnabled, speak, voiceName: selectedVoice?.name ?? "Suara perangkat" };
}
