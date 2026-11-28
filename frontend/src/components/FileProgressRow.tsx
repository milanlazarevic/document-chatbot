import type { FileStatus, FileUploadState } from "../hooks/useUploadDocuments";
import { formatFileSize } from "../lib/formatFileSize";

const STATUS_ICON: Record<FileStatus, string> = {
  queued: "⏳",
  uploading: "🚀",
  parsing: "👀",
  indexing: "🧠",
  ready: "✅",
  error: "😬",
};

const STATUS_LABEL: Record<FileStatus, string> = {
  queued: "Waiting in line",
  uploading: "Uploading",
  parsing: "Reading every page",
  indexing: "Learning the contents",
  ready: "Ready to chat",
  error: "Something went wrong",
};

const BAR_COLOR: Record<FileStatus, string> = {
  queued: "bg-primary-300",
  uploading: "bg-primary-500",
  parsing: "bg-primary-500",
  indexing: "bg-primary-500",
  ready: "bg-accent-400",
  error: "bg-red-400",
};

interface FileProgressRowProps {
  file: FileUploadState;
}

export default function FileProgressRow({ file }: FileProgressRowProps) {
  const { name, sizeBytes, status, percent, errorMessage } = file;
  const isProcessing =
    status === "uploading" || status === "parsing" || status === "indexing";

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="text-2xl">
          {STATUS_ICON[status]}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-bold text-slate-900">{name}</p>
          <p className="text-sm text-slate-500">
            {formatFileSize(sizeBytes)} - {STATUS_LABEL[status]}
            {isProcessing && (
              <span
                aria-hidden="true"
                className="ml-2 inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent align-middle"
              />
            )}
          </p>
        </div>
        <span className="text-sm font-bold text-primary-700">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={`Progress for ${name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"
      >
        <div
          className={`h-full rounded-full bg-green-300 transition-all duration-500 ease-out ${BAR_COLOR[status]}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {errorMessage && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {errorMessage}
        </p>
      )}
    </li>
  );
}
