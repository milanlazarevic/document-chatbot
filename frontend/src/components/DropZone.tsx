import { useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { ACCEPT_ATTRIBUTE } from "../lib/validateFiles";

interface DropZoneProps {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
}

function DropZone({ onFiles, disabled = false }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (!disabled) onFiles(Array.from(event.dataTransfer.files));
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  };

  const stateClasses = disabled
    ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
    : isDragging
      ? "scale-[1.02] border-accent-400 bg-accent-50"
      : "cursor-pointer border-primary-300 bg-primary-50 hover:border-primary-500 hover:bg-primary-100";

  return (
    <label
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      aria-disabled={disabled}
      className={`flex flex-col items-center gap-3 rounded-3xl border-4 border-dashed px-6 py-14 text-center transition-all duration-200 focus-within:ring-4 focus-within:ring-primary-300 ${stateClasses}`}
    >
      <input
        type="file"
        multiple
        accept={ACCEPT_ATTRIBUTE}
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none text-6xl ${isDragging ? "motion-safe:animate-wiggle" : "motion-safe:animate-float"}`}
      >
        {isDragging ? "🎉" : "📚"}
      </span>
      <span className="pointer-events-none text-xl font-extrabold text-primary-900">
        {isDragging ? "Drop them right here!" : "Drop your documents here"}
      </span>
      <span className="pointer-events-none text-sm text-slate-600">
        or click to browse. PDF, DOC and DOCX files work.
      </span>
    </label>
  );
}

export default DropZone;
