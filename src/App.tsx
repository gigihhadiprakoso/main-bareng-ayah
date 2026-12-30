import { useEffect, useMemo, useRef, useState } from "react";
import FaceTrace from "./FaceTrace";
import { ACTIVITIES, CATEGORIES, activitiesFor } from "./data/activities";
import { reactions } from "./data/narration";
import { useCameraMotion } from "./hooks/useCameraMotion";
import { useSpeech } from "./hooks/useSpeech";
import type { Activity, Category } from "./types";
import "./styles.css";

type Screen = "home" | "duration" | "category" | "setup" | "play" | "done";
type Result = "matched" | "tried" | "skipped";

const SESSION_OPTIONS = [3, 5] as const;

function shuffle<T>(items: T[]): T[] {
  return [...items].sort(() => Math.random() - 0.5);
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [duration, setDuration] = useState<(typeof SESSION_OPTIONS)[number]>(3);
  const [category, setCategory] = useState<Category>("body");
  const [playlist, setPlaylist] = useState<Activity[]>([]);
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(180);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const { enabled: soundOn, setEnabled: setSoundOn, speak, stop, prepare, voiceName } = useSpeech();
  const prompt = useRef<Promise<void>>(Promise.resolve());
  const [replay, setReplay] = useState(0);

  const activity = playlist[index] ?? ACTIVITIES[0];

  const camera = useCameraMotion(screen === "play" ? activity.target : null, () => {
    setResult(current => current ?? "matched");
  });
  const { stopCamera } = camera;
  const cameraOn = screen === "play" && ["loading", "ready", "preview"].includes(camera.status);

  const chooseCategory = (nextCategory: Category) => {
    setCategory(nextCategory);
    setScreen("setup");
  };

  const begin = async (withCamera: boolean) => {
    prepare();
    setNotice("");
    if (withCamera) {
      if (!await camera.startCamera()) return;
    } else {
      stopCamera();
    }
    setScreen("play");
  };

  const restart = () => {
    stop();
    stopCamera();
    setScreen("home");
    setNotice("");
  };

  useEffect(() => {
    if (screen !== "setup") return;
    const nextPlaylist = shuffle(activitiesFor(category));
    setPlaylist(nextPlaylist);
    setIndex(0);
    setRemaining(duration * 60);
    setResult(null);
  }, [category, duration, screen]);

  useEffect(() => {
    if (screen !== "play" || result) return;
    setNotice("");
    let cancelled = false;
    let timeout: number;
    prompt.current = speak(activity.target);
    prompt.current.then(() => {
      if (cancelled) return;
      timeout = window.setTimeout(() => {
        setNotice("Tidak apa-apa. Ayah contohkan dulu, atau pilih Lewati.");
        prompt.current = speak("help");
      }, 15000);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [activity.target, replay, result, screen, speak]);

  useEffect(() => {
    if (screen !== "play" || !result) return;
    const praise = ["great", "yes", "yay"] as const;
    const cue = result === "matched" ? praise[index % praise.length] : result;
    setNotice(reactions[cue]);
    let cancelled = false;
    const pause = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));
    const respond = async () => {
      // Deteksi kamera bisa selesai sebelum narator selesai berbicara.
      if (result === "matched" && soundOn) {
        await prompt.current;
        await pause(160);
      }
      if (cancelled) return;
      await speak(cue);
      if (soundOn && !cancelled) await pause(result === "skipped" ? 180 : 350);
    };
    Promise.all([pause(1300), respond()]).then(() => {
      if (cancelled) return;
      setIndex(current => (current + 1) % playlist.length);
      setResult(null);
      setNotice("");
    });
    return () => { cancelled = true; };
  }, [index, playlist.length, result, screen, soundOn, speak]);

  useEffect(() => {
    if (screen !== "play") return;
    const interval = window.setInterval(() => setRemaining(seconds => seconds - 1), 1000);
    return () => window.clearInterval(interval);
  }, [screen]);

  useEffect(() => {
    if (screen !== "play" || remaining > 0) return;
    stopCamera();
    setScreen("done");
    void speak("done");
  }, [remaining, screen, speak, stopCamera]);

  const progress = useMemo(() => `${index + 1} dari ${playlist.length || 1}`, [index, playlist.length]);

  return (
    <main className={`app-shell ${cameraOn ? "camera-playing" : ""}`}>
      <video ref={camera.videoRef} className={cameraOn ? "camera-fullscreen" : "camera-hidden"} autoPlay muted playsInline />
      {cameraOn && <FaceTrace video={camera.videoRef.current} faces={camera.faceMeshes} poses={camera.poseMeshes} target={activity.target} visible={camera.status === "ready"} />}

      <header className="topbar">
        <button className="brand" type="button" onClick={restart} aria-label="Kembali ke beranda">
          <span aria-hidden="true">🌞</span>
          <span>Main Bareng Ayah</span>
        </button>
        {screen === "play" && <div className="timer" aria-label={`Sisa waktu ${formatTime(remaining)}`}>⏱ {formatTime(remaining)}</div>}
      </header>

      {screen === "home" && (
        <section className="card hero">
          <div className="hero-illustration" aria-hidden="true">🧒🤝🧔</div>
          <p className="eyebrow">SESI BERMAIN BERSAMA</p>
          <h1>Gerak, ngobrol, dan bermain bersama Ayah.</h1>
          <p className="lead">Game pendek untuk mengajak anak mengenal tubuh dan bergerak. Tidak ada iklan atau video otomatis.</p>
          <button className="button primary" type="button" onClick={() => setScreen("duration")}>Mulai bermain <span aria-hidden="true">→</span></button>
          <div className="home-notes">
            <p>👨‍👧 Selalu dampingi anak saat bermain.</p>
            <p>📵 Setelah selesai, lanjutkan kegiatan tanpa layar.</p>
          </div>
          <label className="sound-toggle">
            <input type="checkbox" checked={soundOn} onChange={(event) => setSoundOn(event.target.checked)} />
            <span>🔊 Suara instruksi ({voiceName})</span>
          </label>
        </section>
      )}

      {screen === "duration" && (
        <section className="card choices">
          <button className="back" type="button" onClick={() => setScreen("home")}>← Kembali</button>
          <p className="eyebrow">LANGKAH 1 DARI 2</p>
          <h1>Mau bermain berapa lama?</h1>
          <p className="lead">Pilih sesi pendek agar tetap ada banyak waktu bermain tanpa layar.</p>
          <div className="choice-grid">
            {SESSION_OPTIONS.map((option) => (
              <button key={option} type="button" className={`choice ${duration === option ? "selected" : ""}`} onClick={() => setDuration(option)}>
                <strong>{option}</strong><span>menit</span>
              </button>
            ))}
          </div>
          <button className="button primary" type="button" onClick={() => setScreen("category")}>Lanjut pilih permainan →</button>
        </section>
      )}

      {screen === "category" && (
        <section className="card choices">
          <button className="back" type="button" onClick={() => setScreen("duration")}>← Kembali</button>
          <p className="eyebrow">LANGKAH 2 DARI 2</p>
          <h1>Mau bermain apa?</h1>
          <div className="category-list">
            {CATEGORIES.map((item) => (
              <button key={item.id} className="category-card" type="button" onClick={() => chooseCategory(item.id)}>
                <span className="category-emoji" aria-hidden="true">{item.emoji}</span>
                <span><strong>{item.title}</strong><small>{item.subtitle}</small></span>
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {screen === "setup" && (
        <section className="card setup">
          <button className="back" type="button" onClick={() => { stopCamera(); setScreen("category"); }}>← Kembali</button>
          <div className="big-emoji" aria-hidden="true">{category === "body" ? "👀" : "🙌"}</div>
          <p className="eyebrow">SIAP BERMAIN</p>
          <h1>{category === "body" ? "Kenali Tubuhku" : "Gerak Bersama"}</h1>
          <p className="lead">{category === "body" ? "Untuk permainan wajah, dekatkan diri ke kamera. Untuk lutut dan kaki, mundur satu langkah." : "Letakkan perangkat di penyangga yang stabil dan beri ruang untuk bergerak."}</p>
          <div className="setup-actions">
            <button className="button primary" type="button" onClick={() => void begin(true)} disabled={camera.status === "starting"}>
              {camera.status === "starting" ? "Menyiapkan kamera…" : "Mulai dengan kamera"}
            </button>
            <button className="button secondary" type="button" onClick={() => void begin(false)}>Main tanpa kamera</button>
          </div>
          <p className="privacy-note">🔒 Kamera hanya dianalisis di perangkat ini. Tidak ada video yang disimpan atau dikirim.</p>
          {camera.error && <p className="alert" role="alert">{camera.error}</p>}
        </section>
      )}

      {screen === "play" && (
        <section className="play-screen">
          <div className="progress-row"><span>Aktivitas {progress}</span><span>{cameraOn ? "● Kamera aktif" : "○ Mode bersama"}</span></div>
          <article className={`activity-card ${cameraOn ? "camera-mode" : ""}`}>
            <div className="activity-emoji" aria-hidden="true">{activity.emoji}</div>
            <p className="eyebrow">AYO BERSAMA AYAH</p>
            <h1>{activity.childPrompt}</h1>
            <p className="parent-prompt">Untuk Ayah: {activity.parentPrompt}</p>
            {notice && <p className={`notice ${result ? "success" : ""}`}>{notice}</p>}
            {camera.error && <p className="alert" role="alert">{camera.error}</p>}
            {cameraOn && camera.status !== "ready" && (
              <p className="camera-status" role="status">
                {camera.status === "loading" ? "Menyiapkan deteksi…" : "Deteksi otomatis tidak aktif. Gunakan tombol di bawah."}
              </p>
            )}
            <div className="activity-actions">
              <button className="button round" type="button" disabled={!!result || !soundOn} onClick={() => setReplay(count => count + 1)} aria-label="Ulangi instruksi">🔊</button>
              <button className="button secondary" type="button" disabled={!!result} onClick={() => setResult("skipped")}>Lewati</button>
              <button className="button primary" type="button" disabled={!!result} onClick={() => setResult("tried")}>Sudah mencoba</button>
            </div>
          </article>
        </section>
      )}

      {screen === "done" && (
        <section className="card done">
          <div className="hero-illustration" aria-hidden="true">🎉</div>
          <p className="eyebrow">SESI SELESAI</p>
          <h1>Hebat bermain bersama!</h1>
          <p className="lead">{activity.offlineFollowUp}</p>
          <p className="screen-off">Sekarang tutup layar dan lanjutkan bermain bersama Ayah.</p>
          <button className="button primary" type="button" onClick={restart}>Selesai</button>
        </section>
      )}
    </main>
  );
}
