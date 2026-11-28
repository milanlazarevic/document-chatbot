import { useState } from "react";
import { useUploadDocuments } from "../hooks/useUploadDocuments";
import { validateFiles } from "../lib/validateFiles";
import type { RejectedFile } from "../lib/validateFiles";
import DropZone from "./DropZone";
import FileProgressRow from "./FileProgressRow";
import { useNavigate } from "react-router";

function FileUpload() {
  const { files, status, errorMessage, upload, cancel } = useUploadDocuments();
  const [rejectedFiles, setRejectedFiles] = useState<RejectedFile[]>([]);
  const navigate = useNavigate();

  const isUploading = status === "pending";
  const allReady =
    status === "success" &&
    files.length > 0 &&
    files.every((file) => file.status === "ready");

  const handleFiles = (selected: File[]) => {
    const { accepted, rejected } = validateFiles(selected);
    setRejectedFiles(rejected);
    if (accepted.length > 0) upload(accepted);
  };
  const handleAskChatbot = () => {
    navigate("/chat", { state: { documents: files.map((file) => file.name) } });
  };

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <header className="text-center">
        <h1 className="text-3xl font-extrabold text-primary-700 sm:text-4xl">
          Chat with your documents
        </h1>
        <p className="mt-2 text-slate-600">
          Upload one or more files and ask anything about them.
        </p>
      </header>

      <DropZone onFiles={handleFiles} disabled={isUploading} />

      {rejectedFiles.length > 0 && (
        <ul
          role="alert"
          className="flex flex-col gap-2 rounded-2xl bg-accent-50 p-4 text-sm text-slate-800"
        >
          {rejectedFiles.map(({ name, reason }) => (
            <li key={name}>
              <span className="font-bold">{name}</span> was skipped. {reason}
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul aria-live="polite" className="flex flex-col gap-3">
          {files.map((file) => (
            <FileProgressRow key={file.name} file={file} />
          ))}
        </ul>
      )}

      {status === "error" && (
        <p
          role="alert"
          className="rounded-2xl bg-red-50 p-4 text-sm text-red-700"
        >
          {errorMessage ?? "Upload failed."} Add your files again to retry.
        </p>
      )}

      {allReady && (
        <>
          <p
            role="status"
            className="text-center text-lg font-bold text-primary-700 motion-safe:animate-pop"
          >
            All done! Your documents are ready 🎉
          </p>
          <button
            type="button"
            onClick={handleAskChatbot}
            className="mx-auto rounded-full cursor-pointer bg-primary-600 px-8 py-3 font-bold text-white bg-black shadow-lg shadow-primary-500/20 transition hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-300 active:scale-[0.98]"
          >
            Ask our chatbot
          </button>
        </>
      )}

      {isUploading && (
        <button
          type="button"
          onClick={cancel}
          className="mx-auto rounded-full border-2 border-primary-500 px-6 py-2 font-bold text-primary-700 transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-300"
        >
          Cancel upload
        </button>
      )}
    </section>
  );
}

export default FileUpload;
