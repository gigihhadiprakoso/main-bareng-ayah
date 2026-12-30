import { useEffect, useRef } from "react";
import type { Target } from "./types";

type Point = { x: number; y: number };

type TraceProps = {
  video: HTMLVideoElement | null;
  faces: Point[][];
  poses: Point[][];
  target: Target;
  visible: boolean;
};

const FACE_TARGETS = new Set<Target>(["eyes", "ears", "nose", "mouth", "cheeks", "head"]);
const FACE_OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const LEFT_EYE = [33, 160, 158, 133, 153, 144];
const RIGHT_EYE = [362, 385, 387, 263, 373, 380];
const MOUTH = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
const NOSE = [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 98, 97, 326, 327, 2];
const UPPER_BODY = [[11, 12], [11, 13, 15], [12, 14, 16]];
const SHOULDERS = [[11, 12], [11, 13], [12, 14]];
const KNEES = [[23, 25, 27], [24, 26, 28]];
const FEET = [[27, 29, 31], [28, 30, 32]];

function path(context: CanvasRenderingContext2D, points: Point[], indexes: number[], transform: (point: Point) => Point, closed = true) {
  const selected = indexes.map((index) => points[index]).filter((point): point is Point => Boolean(point));
  if (selected.length < 2) return;
  context.beginPath();
  selected.forEach((point, index) => {
    const placed = transform(point);
    if (index === 0) context.moveTo(placed.x, placed.y);
    else context.lineTo(placed.x, placed.y);
  });
  if (closed) context.closePath();
  context.stroke();
}

function faceBounds(points: Point[]) {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}

function highlightFace(context: CanvasRenderingContext2D, face: Point[], target: Target, transform: (point: Point) => Point) {
  if (!face.length) return;
  if (target === "eyes") {
    path(context, face, LEFT_EYE, transform);
    path(context, face, RIGHT_EYE, transform);
    return;
  }
  if (target === "mouth") return path(context, face, MOUTH, transform);
  if (target === "nose") return path(context, face, NOSE, transform);
  if (target === "head") return path(context, face, FACE_OVAL, transform);

  const bounds = faceBounds(face);
  const width = bounds.right - bounds.left;
  const height = bounds.bottom - bounds.top;
  const ellipse = (x: number, y: number, rx: number, ry: number) => {
    const center = transform({ x, y });
    const edgeX = transform({ x: x + rx, y });
    const edgeY = transform({ x, y: y + ry });
    context.beginPath();
    context.ellipse(center.x, center.y, Math.abs(edgeX.x - center.x), Math.abs(edgeY.y - center.y), 0, 0, Math.PI * 2);
    context.stroke();
  };
  if (target === "ears") {
    ellipse(bounds.left - width * 0.06, bounds.top + height * 0.5, width * 0.12, height * 0.18);
    ellipse(bounds.right + width * 0.06, bounds.top + height * 0.5, width * 0.12, height * 0.18);
  }
  if (target === "cheeks") {
    ellipse(bounds.left + width * 0.22, bounds.top + height * 0.64, width * 0.16, height * 0.13);
    ellipse(bounds.left + width * 0.78, bounds.top + height * 0.64, width * 0.16, height * 0.13);
  }
}

function highlightBody(context: CanvasRenderingContext2D, pose: Point[], target: Target, transform: (point: Point) => Point) {
  if (!pose.length) return;
  const parts = target === "shoulders" ? SHOULDERS : target === "knees" ? KNEES : target === "feet" ? FEET : UPPER_BODY;
  parts.forEach((indexes) => path(context, pose, indexes, transform, false));
  const emphasis = target === "shoulders" ? [11, 12] : target === "knees" ? [25, 26] : target === "feet" ? [27, 28, 31, 32] : [];
  emphasis.forEach((index) => {
    const point = pose[index];
    if (!point) return;
    const placed = transform(point);
    context.beginPath();
    context.arc(placed.x, placed.y, 9, 0, Math.PI * 2);
    context.stroke();
  });
}

export default function FaceTrace({ video, faces, poses, target, visible }: TraceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !video || !visible) return;
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      const context = canvas.getContext("2d");
      if (!context) return;
      context.scale(dpr, dpr);
      context.clearRect(0, 0, rect.width, rect.height);
      if (!video.videoWidth || !video.videoHeight) return;

      const scale = Math.max(rect.width / video.videoWidth, rect.height / video.videoHeight);
      const offsetX = (rect.width - video.videoWidth * scale) / 2;
      const offsetY = (rect.height - video.videoHeight * scale) / 2;
      const transform = (point: Point): Point => ({
        x: rect.width - (offsetX + point.x * video.videoWidth * scale),
        y: offsetY + point.y * video.videoHeight * scale
      });

      context.lineJoin = "round";
      context.lineCap = "round";
      context.lineWidth = 2.8;
      context.shadowBlur = 14;
      context.shadowColor = "#61fff0";
      context.strokeStyle = "#8dfff2";
      if (FACE_TARGETS.has(target)) faces.forEach((face) => highlightFace(context, face, target, transform));
      else poses.forEach((pose) => highlightBody(context, pose, target, transform));
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    video.addEventListener("loadedmetadata", draw);
    return () => {
      observer.disconnect();
      video.removeEventListener("loadedmetadata", draw);
    };
  }, [faces, poses, target, video, visible]);

  return <canvas ref={canvasRef} className="face-trace" aria-hidden="true" />;
}
