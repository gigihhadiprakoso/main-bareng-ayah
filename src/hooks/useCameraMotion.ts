import { useCallback, useEffect, useRef, useState } from "react";
import wasmLoader from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinary from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import fallbackLoader from "@mediapipe/tasks-vision/vision_wasm_nosimd_internal.js?url";
import fallbackBinary from "@mediapipe/tasks-vision/vision_wasm_nosimd_internal.wasm?url";
import type { CameraStatus, Target } from "../types";

type Point = { x: number; y: number; visibility?: number };
type VisionTask = {
  detectForVideo: (video: HTMLVideoElement, timestamp: number) => { landmarks?: Point[][]; faceLandmarks?: Point[][] };
  close?: () => void;
};

type Detectors = { pose: VisionTask; hands: VisionTask; face: VisionTask };

const MODELS = {
  pose: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task",
  hands: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task",
  face: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task"
};

const FACE_TARGETS = new Set<Target>(["eyes", "ears", "nose", "mouth", "cheeks", "head"]);
const BODY_TARGETS = new Set<Target>(["shoulders", "knees", "feet"]);

function average(points: Point[]): Point | null {
  if (!points.length) return null;
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length
  };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function handTouchPoints(landmarks: Point[][] | undefined): Point[] {
  return (landmarks ?? []).flatMap((hand) => {
    // Ujung telunjuk dan ibu jari jauh lebih dekat dengan bagian tubuh yang disentuh
    // dibanding pusat telapak tangan.
    return [hand[8], hand[4], hand[12]].filter((point): point is Point => Boolean(point));
  });
}

function nearestHand(hands: Point[], targets: Point[], radius: number): boolean {
  return hands.some((hand) => targets.some((target) => distance(hand, target) <= radius));
}

function faceTarget(face: Point[], target: Target): { points: Point[]; radius: number } | null {
  if (!face.length) return null;
  const xs = face.map((point) => point.x);
  const ys = face.map((point) => point.y);
  const left = Math.min(...xs);
  const right = Math.max(...xs);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const width = right - left;
  const height = bottom - top;
  const centerX = (left + right) / 2;
  const at = (x: number, y: number): Point => ({ x: left + width * x, y: top + height * y });
  const landmarkCenter = (indexes: number[]): Point | null => average(indexes.map((index) => face[index]).filter((point): point is Point => Boolean(point)));

  switch (target) {
    case "eyes":
      return {
        points: [landmarkCenter([33, 133, 159, 145]), landmarkCenter([362, 263, 386, 374])].filter((point): point is Point => Boolean(point)),
        radius: width * 0.19
      };
    case "ears":
      return { points: [{ x: left - width * 0.08, y: top + height * 0.5 }, { x: right + width * 0.08, y: top + height * 0.5 }], radius: width * 0.28 };
    case "nose":
      return { points: [landmarkCenter([1, 4, 5, 6]) ?? { x: centerX, y: top + height * 0.53 }], radius: width * 0.18 };
    case "mouth":
      return { points: [landmarkCenter([13, 14, 61, 291]) ?? { x: centerX, y: top + height * 0.72 }], radius: width * 0.19 };
    case "cheeks":
      return { points: [at(0.2, 0.62), at(0.8, 0.62)], radius: width * 0.28 };
    case "head":
      return { points: [{ x: centerX, y: top - height * 0.05 }], radius: Math.max(width, height) * 0.34 };
    default:
      return null;
  }
}

function movementMatches(target: Target, pose: Point[], waveHistory: number[]): boolean {
  const leftShoulder = pose[11];
  const rightShoulder = pose[12];
  const leftWrist = pose[15];
  const rightWrist = pose[16];
  const leftHip = pose[23];
  const rightHip = pose[24];
  const leftKnee = pose[25];
  const rightKnee = pose[26];
  if (!leftShoulder || !rightShoulder || !leftWrist || !rightWrist) return false;

  const shoulderWidth = distance(leftShoulder, rightShoulder);
  if (target === "hands_up") {
    return leftWrist.y < leftShoulder.y && rightWrist.y < rightShoulder.y;
  }
  if (target === "arms_wide") {
    return Math.abs(leftWrist.x - rightWrist.x) > shoulderWidth * 1.8 && Math.abs(leftWrist.y - rightWrist.y) < shoulderWidth * 0.8;
  }
  if (target === "one_hand_up") {
    return leftWrist.y < leftShoulder.y || rightWrist.y < rightShoulder.y;
  }
  if (target === "clap") {
    return distance(leftWrist, rightWrist) < shoulderWidth * 0.52;
  }
  if (target === "self_hug") {
    return distance(leftWrist, rightShoulder) < shoulderWidth * 0.8 && distance(rightWrist, leftShoulder) < shoulderWidth * 0.8;
  }
  if (target === "hands_to_chest") {
    const chest = { x: (leftShoulder.x + rightShoulder.x) / 2, y: (leftShoulder.y + rightShoulder.y) / 2 + shoulderWidth * 0.58 };
    return distance(leftWrist, chest) < shoulderWidth * 0.9 && distance(rightWrist, chest) < shoulderWidth * 0.9;
  }
  if (target === "wave") {
    const raisedWrist = leftWrist.y < leftShoulder.y ? leftWrist : rightWrist.y < rightShoulder.y ? rightWrist : null;
    if (!raisedWrist) return false;
    waveHistory.push(raisedWrist.x);
    if (waveHistory.length > 10) waveHistory.shift();
    return waveHistory.length >= 7 && Math.max(...waveHistory) - Math.min(...waveHistory) > shoulderWidth * 0.55;
  }
  return false;
}

function bodyTargetMatches(target: Target, pose: Point[], hands: Point[]): boolean {
  const pairs: Record<"shoulders" | "knees" | "feet", [number, number]> = {
    shoulders: [11, 12],
    knees: [25, 26],
    feet: [27, 28]
  };
  if (!BODY_TARGETS.has(target)) return false;
  const [firstIndex, secondIndex] = pairs[target as "shoulders" | "knees" | "feet"];
  const first = pose[firstIndex];
  const second = pose[secondIndex];
  const leftShoulder = pose[11];
  const rightShoulder = pose[12];
  if (!first || !second || !leftShoulder || !rightShoulder) return false;
  const bodyScale = distance(leftShoulder, rightShoulder);
  const multiplier = target === "feet" ? 0.78 : 0.62;
  return nearestHand(hands, [first, second], bodyScale * multiplier);
}

export function useCameraMotion(target: Target | null, onMatch: () => void) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestRef = useRef(0);
  const detectorsRef = useRef<Detectors | null>(null);
  const loadingRef = useRef<Promise<Detectors> | null>(null);
  const onMatchRef = useRef(onMatch);
  const frameRef = useRef<number | null>(null);
  const lastRunRef = useRef(0);
  const waveHistoryRef = useRef<number[]>([]);
  const matchStreakRef = useRef(0);
  const hasMatchedRef = useRef(false);
  const lastFaceRef = useRef<{ points: Point[]; timestamp: number } | null>(null);
  const [status, setStatus] = useState<CameraStatus>("off");
  const [error, setError] = useState<string | null>(null);
  const [faceMeshes, setFaceMeshes] = useState<Point[][]>([]);
  const [poseMeshes, setPoseMeshes] = useState<Point[][]>([]);

  useEffect(() => {
    onMatchRef.current = onMatch;
  }, [onMatch]);

  const createDetectors = useCallback(async (): Promise<Detectors> => {
    const vision = await import("@mediapipe/tasks-vision");
    const fileset = await vision.FilesetResolver.isSimdSupported()
      ? { wasmLoaderPath: wasmLoader, wasmBinaryPath: wasmBinary }
      : { wasmLoaderPath: fallbackLoader, wasmBinaryPath: fallbackBinary };
    const baseOptions = (modelAssetPath: string) => ({ modelAssetPath, delegate: "GPU" as const });
    const tasks = await Promise.allSettled([
      vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: baseOptions(MODELS.pose),
        runningMode: "VIDEO",
        numPoses: 2,
        minPoseDetectionConfidence: 0.45,
        minTrackingConfidence: 0.45
      }),
      vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: baseOptions(MODELS.hands),
        runningMode: "VIDEO",
        numHands: 4,
        minHandDetectionConfidence: 0.45,
        minTrackingConfidence: 0.45
      }),
      vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: baseOptions(MODELS.face),
        runningMode: "VIDEO",
        numFaces: 2,
        minFaceDetectionConfidence: 0.45,
        minTrackingConfidence: 0.45
      })
    ]);
    const [pose, hands, face] = tasks;
    if (pose.status === "fulfilled" && hands.status === "fulfilled" && face.status === "fulfilled") {
      return { pose: pose.value, hands: hands.value, face: face.value };
    }
    for (const task of tasks) if (task.status === "fulfilled") task.value.close();
    throw new Error("Model deteksi gagal dimuat.");
  }, []);

  const stopCamera = useCallback(() => {
    requestRef.current++;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    lastFaceRef.current = null;
    setFaceMeshes([]);
    setPoseMeshes([]);
    setError(null);
    setStatus("off");
  }, []);

  const startCamera = useCallback(async () => {
    const request = ++requestRef.current;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      setError(window.isSecureContext
        ? "Browser ini tidak mendukung kamera. Coba buka di Chrome atau Safari."
        : "Kamera memerlukan HTTPS atau localhost. Alamat IP dengan HTTP tidak bisa mengakses kamera.");
      return false;
    }

    try {
      setStatus("starting");
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }
      });
      if (request !== requestRef.current || !videoRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return false;
      }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      setStatus("loading");
      return true;
    } catch (reason) {
      if (request !== requestRef.current) return false;
      stopCamera();
      setStatus("error");
      const name = reason instanceof Error ? reason.name : "";
      setError(name === "NotAllowedError" ? "Izinkan kamera di pengaturan situs dan perangkat, lalu coba lagi."
        : name === "NotFoundError" ? "Kamera tidak ditemukan. Periksa sambungan kamera, lalu coba lagi."
        : "Kamera tidak bisa dibuka. Tutup aplikasi lain yang memakai kamera, lalu coba lagi.");
      return false;
    }
  }, [stopCamera]);

  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (status !== "loading" || !video || !stream) return;
    const current = () => streamRef.current === stream;
    void video.play().then(async () => {
      if (!current()) return;
      try {
        loadingRef.current ??= createDetectors();
        const detectors = await loadingRef.current;
        if (current()) {
          detectorsRef.current = detectors;
          setStatus("ready");
        }
      } catch {
        loadingRef.current = null;
        if (current()) setStatus("preview");
      }
    }, () => {
      if (!current()) return;
      stopCamera();
      setStatus("error");
      setError("Gambar kamera tidak bisa diputar. Coba mulai lagi.");
    });
  }, [status, createDetectors, stopCamera]);

  useEffect(() => {
    matchStreakRef.current = 0;
    waveHistoryRef.current = [];
    hasMatchedRef.current = false;
    if (!target || status !== "ready" || !videoRef.current || !detectorsRef.current) return;

    const video = videoRef.current;
    const runDetection = (now: number) => {
      if (hasMatchedRef.current) return;
      frameRef.current = requestAnimationFrame(runDetection);
      if (now - lastRunRef.current < 90 || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
      lastRunRef.current = now;
      const detectors = detectorsRef.current;
      if (!detectors) return;

      try {
        let matched = false;
        const faceResult = detectors.face.detectForVideo(video, now);
        setFaceMeshes(faceResult.faceLandmarks ?? []);
        const detectedFace = faceResult.faceLandmarks?.[0] ?? [];
        if (detectedFace.length) lastFaceRef.current = { points: detectedFace, timestamp: now };
        if (FACE_TARGETS.has(target)) {
          const handResult = detectors.hands.detectForVideo(video, now);
          setPoseMeshes([]);
          // Saat tangan menutup mata, landmark wajah kadang hilang sesaat. Gunakan posisi
          // wajah terakhir kurang dari 0,45 detik agar sentuhan tetap bisa terbaca.
          const faceForMatch = detectedFace.length
            ? detectedFace
            : now - (lastFaceRef.current?.timestamp ?? 0) < 450
              ? lastFaceRef.current?.points ?? []
              : [];
          const zone = faceTarget(faceForMatch, target);
          matched = Boolean(zone && nearestHand(handTouchPoints(handResult.landmarks), zone.points, zone.radius));
        } else if (BODY_TARGETS.has(target)) {
          const [poseResult, handResult] = [detectors.pose.detectForVideo(video, now), detectors.hands.detectForVideo(video, now)];
          setPoseMeshes(poseResult.landmarks ?? []);
          matched = bodyTargetMatches(target, poseResult.landmarks?.[0] ?? [], handTouchPoints(handResult.landmarks));
        } else {
          const poseResult = detectors.pose.detectForVideo(video, now);
          setPoseMeshes(poseResult.landmarks ?? []);
          matched = movementMatches(target, poseResult.landmarks?.[0] ?? [], waveHistoryRef.current);
        }

        matchStreakRef.current = matched ? matchStreakRef.current + 1 : 0;
        const requiredStreak = target === "eyes" ? 2 : FACE_TARGETS.has(target) ? 3 : 4;
        if (matchStreakRef.current >= requiredStreak) {
          hasMatchedRef.current = true;
          onMatchRef.current();
        }
      } catch {
        // Kamera dapat tetap dipakai dalam mode manual jika deteksi gagal pada satu frame.
      }
    };

    frameRef.current = requestAnimationFrame(runDetection);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [status, target]);

  useEffect(
    () => () => {
      requestRef.current++;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      void loadingRef.current?.then(detectors => {
        Object.values(detectors).forEach(detector => detector.close?.());
      }, () => {});
    },
    []
  );

  return { videoRef, status, error, faceMeshes, poseMeshes, startCamera, stopCamera };
}
