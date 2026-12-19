"use client";

import { ImagePlus, Move, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// Profile photo picker with a built-in crop editor:
// - select a photo from the local PC
// - drag the selection frame to choose the area, drag its corner
//   (or use the size slider) to resize it, pick the output size
// - the cropped square photo is handed to the parent as a Blob,
//   which the parent uploads to ImgBB on save (same flow as before)
// onChange receives { file: Blob | null, removed: boolean }
export default function ProfilePhotoEditor({
  initialImage = "",
  onChange,
  accentButtonClass = "bg-rose-600 hover:bg-rose-700 text-white",
  labelNote = "",
}) {
  const inputRef = useRef(null);
  const imgRef = useRef(null);
  const dragRef = useRef(null);
  const prevBoxRef = useRef(null);

  const [sourceFile, setSourceFile] = useState(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [natural, setNatural] = useState(null);
  const [box, setBox] = useState(null);
  const [sel, setSel] = useState(null);
  const [editing, setEditing] = useState(false);
  const [croppedBlob, setCroppedBlob] = useState(null);
  const [croppedUrl, setCroppedUrl] = useState("");
  const [removed, setRemoved] = useState(false);
  const [outputSize, setOutputSize] = useState(512);
  const [error, setError] = useState("");

  const sourceUrlRef = useRef("");
  const croppedUrlRef = useRef("");

  useEffect(() => {
    sourceUrlRef.current = sourceUrl;
    croppedUrlRef.current = croppedUrl;
  });

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (croppedUrlRef.current) URL.revokeObjectURL(croppedUrlRef.current);
    };
  }, []);

  const clampSel = (next, boxSize) => {
    const maxSize = Math.min(boxSize.w, boxSize.h);
    const size = Math.max(40, Math.min(next.size, maxSize));
    return {
      size,
      x: Math.max(0, Math.min(next.x, boxSize.w - size)),
      y: Math.max(0, Math.min(next.y, boxSize.h - size)),
    };
  };

  // Keep the selection proportional when the displayed size changes
  useEffect(() => {
    const onResize = () => {
      const img = imgRef.current;
      if (!img || !editing) return;

      const nextBox = { w: img.clientWidth, h: img.clientHeight };
      const prevBox = prevBoxRef.current;

      if (!prevBox || !nextBox.w || !nextBox.h) return;

      if (Math.abs(prevBox.w - nextBox.w) > 1 || Math.abs(prevBox.h - nextBox.h) > 1) {
        setBox(nextBox);
        setSel((current) => {
          if (!current) return current;
          const ratioX = nextBox.w / prevBox.w;
          const ratioY = nextBox.h / prevBox.h;
          return clampSel(
            {
              x: current.x * ratioX,
              y: current.y * ratioY,
              size: current.size * ratioX,
            },
            nextBox,
          );
        });
      }
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [editing]);

  const handleImageLoad = () => {
    const img = imgRef.current;
    if (!img) return;

    setNatural({ w: img.naturalWidth, h: img.naturalHeight });
    const size = { w: img.clientWidth, h: img.clientHeight };
    prevBoxRef.current = size;
    setBox(size);

    // Start with a centered selection covering most of the photo
    const selSize = Math.min(size.w, size.h) * 0.8;
    setSel({
      x: (size.w - selSize) / 2,
      y: (size.h - selSize) / 2,
      size: selSize,
    });
  };

  const openPicker = () => inputRef.current?.click();

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be less than 5MB.");
      return;
    }

    if (sourceUrl) URL.revokeObjectURL(sourceUrl);

    setError("");
    setSourceFile(file);
    setSourceUrl(URL.createObjectURL(file));
    setNatural(null);
    setBox(null);
    setSel(null);
    setEditing(true);
  };

  const handleMoveDown = (e) => {
    if (!sel || e.target.dataset.cropHandle) return;
    dragRef.current = {
      mode: "move",
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...sel },
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleResizeDown = (e) => {
    if (!sel) return;
    e.stopPropagation();
    dragRef.current = {
      mode: "resize",
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...sel },
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e) => {
    const drag = dragRef.current;
    if (!drag || !sel || !box) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (drag.mode === "move") {
      setSel(clampSel({ ...drag.orig, x: drag.orig.x + dx, y: drag.orig.y + dy }, box));
    } else {
      setSel(
        clampSel(
          { ...drag.orig, size: drag.orig.size + Math.max(dx, dy) },
          box,
        ),
      );
    }
  };

  const handleDragEnd = () => {
    dragRef.current = null;
  };

  const handleSizeSlider = (e) => {
    if (!sel || !box) return;
    setSel(clampSel({ ...sel, size: Number(e.target.value) }, box));
  };

  const handleConfirmCrop = () => {
    const img = imgRef.current;
    if (!img || !natural || !box || !sel) return;

    const scaleX = natural.w / box.w;
    const scaleY = natural.h / box.h;

    const canvas = document.createElement("canvas");
    canvas.width = outputSize;
    canvas.height = outputSize;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Could not process this photo. Please try another one.");
      return;
    }

    ctx.drawImage(
      img,
      sel.x * scaleX,
      sel.y * scaleY,
      sel.size * scaleX,
      sel.size * scaleY,
      0,
      0,
      outputSize,
      outputSize,
    );

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setError("Could not process this photo. Please try another one.");
          return;
        }

        if (croppedUrl) URL.revokeObjectURL(croppedUrl);

        setCroppedBlob(blob);
        setCroppedUrl(URL.createObjectURL(blob));
        setRemoved(false);
        setEditing(false);
        setError("");
        onChange?.({ file: blob, removed: false });
      },
      "image/jpeg",
      0.92,
    );
  };

  const handleEditAgain = () => {
    if (!croppedBlob) return;

    const file = new File([croppedBlob], "profile-photo.jpg", {
      type: croppedBlob.type || "image/jpeg",
    });

    if (sourceUrl) URL.revokeObjectURL(sourceUrl);

    setSourceFile(file);
    setSourceUrl(URL.createObjectURL(file));
    setNatural(null);
    setBox(null);
    setSel(null);
    setEditing(true);
  };

  const handleRemove = () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    if (croppedUrl) URL.revokeObjectURL(croppedUrl);

    setSourceFile(null);
    setSourceUrl("");
    setCroppedBlob(null);
    setCroppedUrl("");
    setSel(null);
    setNatural(null);
    setBox(null);
    setEditing(false);
    setRemoved(true);
    setError("");
    onChange?.({ file: null, removed: true });
  };

  const hasPhoto = Boolean(croppedUrl || (initialImage && !removed));
  const previewSrc = croppedUrl || (!removed ? initialImage : "");
  const maxSelSize = box ? Math.round(Math.min(box.w, box.h)) : 100;

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        Profile Photo
        {labelNote && (
          <span className="ml-1 text-xs font-normal text-gray-400">
            {labelNote}
          </span>
        )}
      </label>

      {error && (
        <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {editing ? (
        <div className="space-y-4 rounded-xl border border-rose-100 bg-white p-4">
          <div className="flex justify-center overflow-hidden rounded-xl bg-gray-50 p-2">
            <div className="relative inline-block leading-none">
              {sourceUrl && (
                // Local blob preview used as the canvas crop source.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  ref={imgRef}
                  src={sourceUrl}
                  alt="Photo to crop"
                  onLoad={handleImageLoad}
                  className="block max-h-64 w-auto max-w-full"
                />
              )}

              {sel && box && (
                <div
                  onPointerDown={handleMoveDown}
                  onPointerMove={handleDragMove}
                  onPointerUp={handleDragEnd}
                  onPointerCancel={handleDragEnd}
                  className="absolute cursor-move touch-none border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                  style={{ left: sel.x, top: sel.y, width: sel.size, height: sel.size }}
                >
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-white/90">
                    <Move size={20} />
                  </span>
                  <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full border border-gray-300 bg-white" />
                  <span className="absolute -right-1.5 -top-1.5 h-3 w-3 rounded-full border border-gray-300 bg-white" />
                  <span className="absolute -bottom-1.5 -left-1.5 h-3 w-3 rounded-full border border-gray-300 bg-white" />
                  <span
                    data-crop-handle="resize"
                    onPointerDown={handleResizeDown}
                    onPointerMove={handleDragMove}
                    onPointerUp={handleDragEnd}
                    onPointerCancel={handleDragEnd}
                    className="absolute -bottom-2 -right-2 h-4 w-4 cursor-sew-resize rounded-full border border-gray-300 bg-white"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="crop-size" className="mb-1 block text-xs font-medium text-gray-500">
                Selection Size
              </label>
              <input
                id="crop-size"
                type="range"
                min="40"
                max={maxSelSize}
                value={sel ? Math.round(sel.size) : maxSelSize}
                onChange={handleSizeSlider}
                className="w-full accent-rose-600"
              />
            </div>

            <div>
              <label htmlFor="crop-output-size" className="mb-1 block text-xs font-medium text-gray-500">
                Output Size
              </label>
              <select
                id="crop-output-size"
                value={outputSize}
                onChange={(e) => setOutputSize(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-rose-400"
              >
                <option value={256}>256 × 256 px</option>
                <option value={512}>512 × 512 px</option>
                <option value={1024}>1024 × 1024 px</option>
              </select>
            </div>
          </div>

          <p className="text-xs text-gray-400">
            Drag the frame to choose the area, or drag its corner / use the
            slider to resize the selection.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleConfirmCrop}
              disabled={!sel || !box}
              className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${accentButtonClass}`}
            >
              Use This Photo
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : hasPhoto ? (
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-rose-100 bg-white p-4">
          <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full bg-rose-50">
            <Image
              src={previewSrc}
              alt="Profile photo preview"
              width={96}
              height={96}
              unoptimized={previewSrc.startsWith("blob:")}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openPicker}
              className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
            >
              Change Photo
            </button>

            {croppedBlob && (
              <button
                type="button"
                onClick={handleEditAgain}
                className="rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
              >
                Edit Photo
              </button>
            )}

            <button
              type="button"
              onClick={handleRemove}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 transition hover:bg-red-50"
            >
              <X size={16} />
              Remove
            </button>
          </div>

          <p className="w-full text-xs text-gray-400">
            {croppedBlob
              ? "New photo selected. Save your profile to upload it."
              : "Change or remove this photo, then save your profile."}
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          className="flex min-h-32 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center transition hover:border-rose-400"
        >
          <ImagePlus size={32} className="text-rose-600" />
          <span className="mt-2 text-sm font-medium text-gray-700">
            Upload Profile Photo
          </span>
          <span className="mt-1 text-xs text-gray-400">
            JPG, PNG or WEBP · Maximum 5MB · You can crop &amp; resize after
            selecting
          </span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        className="hidden"
      />
    </div>
  );
}
