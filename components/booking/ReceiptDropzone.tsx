"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { useBooking } from "./BookingContext";

interface ReceiptDropzoneProps {
  onFile: (file: { base64: string; name: string }) => void;
  initialFileName?: string;
  initialBase64?: string;
}

export function ReceiptDropzone({
  onFile,
  initialFileName,
  initialBase64,
}: ReceiptDropzoneProps) {
  const { theme } = useBooking();
  const [dragOver, setDragOver] = useState(false);
  const [fileName, setFileName] = useState<string | null>(initialFileName ?? null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    initialBase64 ? `data:image/png;base64,${initialBase64}` : null
  );
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(
    (file: File) => {
      setError(null);
      if (!file.type.startsWith("image/")) {
        setError("Solo se permiten imágenes (PNG, JPG o WEBP)");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("El comprobante no debe superar 5 MB");
        return;
      }
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        setPreviewUrl(result);
        const base64 = result.split(",")[1] || "";
        onFile({ base64, name: file.name });
      };
      reader.readAsDataURL(file);
    },
    [onFile]
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files[0];
        if (f) processFile(f);
      }}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={`cursor-pointer border border-dashed p-6 text-center transition-colors ${theme.radiusControl} ${
        dragOver
          ? theme.isDark
            ? "border-[#E89B75] bg-[#1C1512]"
            : "border-[#111111] bg-[#F7F6F3]"
          : fileName
            ? theme.isDark
              ? "border-[#E89B75]/60 bg-[#1C1512]/70"
              : "border-[#111111]/45 bg-[#F7F6F3]"
            : theme.isDark
              ? "border-[#F6F0EA]/25 bg-[#0A0807] hover:border-[#E89B75]"
              : "border-[#111111]/25 bg-white hover:border-[#111111]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) processFile(f);
        }}
        className="hidden"
      />

      {fileName ? (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 text-left">
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Vista previa del comprobante"
              className={`h-14 w-14 object-cover shrink-0 border ${theme.border} ${theme.radiusControl}`}
            />
          )}
          <div className="min-w-0">
            <p className={`truncate text-sm font-medium ${theme.ink}`}>{fileName}</p>
            <p className={`text-xs ${theme.muted}`}>
              Comprobante cargado · Haz clic para reemplazar
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5 py-2">
          <UploadCloud className={`mx-auto h-5 w-5 ${theme.accentText}`} />
          <p className={`text-sm font-medium ${theme.ink}`}>
            Arrastra o haz clic para subir tu comprobante
          </p>
          <p className={`text-xs ${theme.muted}`}>PNG, JPG o WEBP · Máx. 5 MB</p>
        </div>
      )}

      {error && <p className="mt-2 text-xs font-medium text-red-400">{error}</p>}
    </div>
  );
}
