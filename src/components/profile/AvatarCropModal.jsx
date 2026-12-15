import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, ZoomIn, ZoomOut, RotateCw, RotateCcw, Check, Move } from 'lucide-react';

const OUTPUT_SIZE = 256;

/**
 * Draw the cropped/zoomed/rotated image onto a square canvas context.
 */
function drawCroppedCanvas(ctx, img, size, zoom, rotation, offset) {
  const isRotatedSideways = rotation % 180 !== 0;
  const effW = isRotatedSideways ? img.naturalHeight : img.naturalWidth;
  const effH = isRotatedSideways ? img.naturalWidth : img.naturalHeight;

  const baseScale = Math.max(size / effW, size / effH);
  const drawScale = baseScale * zoom;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size / 2 + offset.x, size / 2 + offset.y);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.scale(drawScale, drawScale);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
}

function clampOffset(img, size, zoom, rotation, offset) {
  if (!img) return { x: 0, y: 0 };
  const isRotatedSideways = rotation % 180 !== 0;
  const effW = isRotatedSideways ? img.naturalHeight : img.naturalWidth;
  const effH = isRotatedSideways ? img.naturalWidth : img.naturalHeight;

  const baseScale = Math.max(size / effW, size / effH);
  const drawScale = baseScale * zoom;
  const drawnW = effW * drawScale;
  const drawnH = effH * drawScale;

  const maxX = Math.max(0, (drawnW - size) / 2);
  const maxY = Math.max(0, (drawnH - size) / 2);

  return {
    x: Math.max(-maxX, Math.min(maxX, offset.x)),
    y: Math.max(-maxY, Math.min(maxY, offset.y)),
  };
}

export function AvatarCropModal({ isOpen, imageSrc, onClose, onConfirm, saving }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const dragStateRef = useRef({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const [imageLoaded, setImageLoaded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  // Load selected image when modal opens
  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    setImageLoaded(false);
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });

    const img = new Image();
    if (imageSrc.startsWith('http')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      imgRef.current = img;
      setImageLoaded(true);
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc]);

  // Redraw preview canvas whenever transform changes
  useEffect(() => {
    if (!imageLoaded || !imgRef.current || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawCroppedCanvas(ctx, imgRef.current, OUTPUT_SIZE, zoom, rotation, offset);
  }, [imageLoaded, zoom, rotation, offset]);

  const handleZoomChange = useCallback(
    (nextZoom) => {
      const clampedZoom = Math.max(1, Math.min(3, Number(nextZoom)));
      setZoom(clampedZoom);
      setOffset((prev) => clampOffset(imgRef.current, OUTPUT_SIZE, clampedZoom, rotation, prev));
    },
    [rotation]
  );

  const handleRotate = () => {
    const nextRot = (rotation + 90) % 360;
    setRotation(nextRot);
    setOffset((prev) => clampOffset(imgRef.current, OUTPUT_SIZE, zoom, nextRot, prev));
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  // Pointer drag handlers for panning inside crop frame
  const handlePointerDown = (e) => {
    if (!imageLoaded) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.dragging) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    const nextOffset = clampOffset(imgRef.current, OUTPUT_SIZE, zoom, rotation, {
      x: dragStateRef.current.origX + dx,
      y: dragStateRef.current.origY + dy,
    });
    setOffset(nextOffset);
  };

  const handlePointerUp = (e) => {
    if (dragStateRef.current.dragging) {
      dragStateRef.current.dragging = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
    }
  };

  const handleConfirm = () => {
    if (!imgRef.current) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = OUTPUT_SIZE;
    exportCanvas.height = OUTPUT_SIZE;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    drawCroppedCanvas(ctx, imgRef.current, OUTPUT_SIZE, zoom, rotation, offset);
    const dataUrl = exportCanvas.toDataURL('image/jpeg', 0.88);
    exportCanvas.toBlob(
      (blob) => {
        if (blob) {
          onConfirm({ blob, dataUrl });
        }
      },
      'image/jpeg',
      0.88
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Sesuaikan Foto Profil</h3>
            <p className="text-[11px] text-slate-400">
              Geser, perbesar, atau putar untuk memangkas foto
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Crop Viewport */}
        <div className="p-6 space-y-5">
          <div className="flex flex-col items-center gap-2">
            <div
              className="relative w-64 h-64 rounded-2xl overflow-hidden bg-slate-100 border-2 border-brand-200 shadow-inner cursor-grab active:cursor-grabbing touch-none select-none"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            >
              <canvas
                ref={canvasRef}
                width={OUTPUT_SIZE}
                height={OUTPUT_SIZE}
                className="w-full h-full block"
              />
              {/* Circular crop guide + frame corners + 3x3 rule-of-thirds grid */}
              <div className="pointer-events-none absolute inset-0">
                {/* 3x3 grid lines */}
                <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
                <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
                <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
                <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />

                {/* Circular frame mask */}
                <div className="w-full h-full rounded-full border-2 border-dashed border-white/85 shadow-[0_0_0_9999px_rgba(15,23,42,0.32)]" />

                {/* Corner frame brackets */}
                <span className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-white/90 rounded-tl" />
                <span className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-white/90 rounded-tr" />
                <span className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-white/90 rounded-bl" />
                <span className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-white/90 rounded-br" />
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
              <Move className="w-3.5 h-3.5" />
              Seret foto untuk mengatur posisi
            </span>
          </div>

          {/* Zoom & Rotate Controls */}
          <div className="space-y-3 bg-slate-50 rounded-2xl p-4 border border-slate-200/80">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleZoomChange(zoom - 0.15)}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-brand-600 transition"
                title="Perkecil"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => handleZoomChange(e.target.value)}
                className="flex-1 accent-brand-600 cursor-pointer"
                aria-label="Zoom foto"
              />
              <button
                type="button"
                onClick={() => handleZoomChange(zoom + 0.15)}
                className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-brand-600 transition"
                title="Perbesar"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-bold text-slate-600 w-10 text-right">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={handleRotate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:text-brand-600 transition"
              >
                <RotateCw className="w-3.5 h-3.5" />
                Putar 90°
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!imageLoaded || saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              {saving ? 'Menyimpan...' : 'Gunakan Foto'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
