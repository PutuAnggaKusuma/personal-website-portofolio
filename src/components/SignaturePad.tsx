"use client";

import { useEffect, useRef, useState } from "react";

interface SignaturePadProps {
  value: string;
  onChange: (dataUrl: string) => void;
}

export default function SignaturePad({ value, onChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const hasStrokeRef = useRef(Boolean(value));
  const lastEmittedRef = useRef<string>("");
  const [hasStroke, setHasStroke] = useState(Boolean(value));

  useEffect(() => {
    // Skip re-decoding when value just echoed our own pointerup stroke so fast multi-strokes are never wiped.
    if (value && value === lastEmittedRef.current) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2.4;

    if (value) {
      const img = new Image();
      img.onload = () => {
        if (drawingRef.current) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = value;
      hasStrokeRef.current = true;
    } else {
      lastEmittedRef.current = "";
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasStrokeRef.current = false;
    }
  }, [value]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const point = getPoint(e);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x + 0.1, point.y + 0.1);
    ctx.stroke();

    drawingRef.current = true;
    hasStrokeRef.current = true;
    setHasStroke(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const point = getPoint(e);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }

  function finishStroke() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas || !hasStrokeRef.current) return;
    const nextUrl = canvas.toDataURL("image/png");
    lastEmittedRef.current = nextUrl;
    onChange(nextUrl);
  }

  function handleClear() {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    lastEmittedRef.current = "";
    hasStrokeRef.current = false;
    setHasStroke(false);
    onChange("");
  }

  const showClearOrStroke = hasStroke || Boolean(value);

  return (
    <div className="space-y-2">
      <div className="relative max-w-xl overflow-hidden border border-[#D9D7D2] bg-white">
        <canvas
          ref={canvasRef}
          width={560}
          height={220}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className="block aspect-[560/220] w-full touch-none cursor-crosshair bg-white"
          aria-label="Client signature canvas"
        />
        {!showClearOrStroke && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center text-xs uppercase tracking-[0.08em] text-[#7A7772]">
            Draw signature here (optional)
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#595959]">
        <span>
          If left blank, the generated PDF will still include your full name and
          submission date.
        </span>
        {showClearOrStroke && (
          <button
            type="button"
            onClick={handleClear}
            className="border border-[#111111] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.08em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white cursor-pointer"
          >
            Clear Signature
          </button>
        )}
      </div>
    </div>
  );
}
