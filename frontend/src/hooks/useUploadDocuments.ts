import { useCallback, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { uploadDocuments } from "../api/api";
import type { UploadEvent, UploadStage } from "../models/documents";

const DOCUMENTS_QUERY_KEY = ["documents"] as const;

export type FileStatus = "queued" | UploadStage | "ready" | "error";

export interface FileUploadState {
  name: string;
  sizeBytes: number;
  status: FileStatus;
  percent: number;
  errorMessage?: string;
}

type FileStateMap = Record<string, FileUploadState>;

function createInitialState(files: File[]): FileStateMap {
  return Object.fromEntries(
    files.map((file) => [
      file.name,
      { name: file.name, sizeBytes: file.size, status: "queued", percent: 0 },
    ]),
  );
}

function patchFile(
  files: FileStateMap,
  name: string,
  update: Partial<FileUploadState>,
): FileStateMap {
  const current = files[name];
  return current ? { ...files, [name]: { ...current, ...update } } : files;
}

function applyEvent(files: FileStateMap, event: UploadEvent): FileStateMap {
  switch (event.type) {
    case "progress":
      return patchFile(files, event.data.fileName, {
        status: event.data.stage,
        percent: event.data.percent,
      });
    case "document_ready":
      return patchFile(files, event.data.name, {
        status: "ready",
        percent: 100,
      });
    case "error":
      return patchFile(files, event.data.fileName, {
        status: "error",
        errorMessage: event.data.message,
      });
    default:
      return files;
  }
}

export function useUploadDocuments() {
  const queryClient = useQueryClient();
  const abortControllerRef = useRef<AbortController | null>(null);
  const [fileStates, setFileStates] = useState<FileStateMap>({});

  const mutation = useMutation({
    mutationFn: async (files: File[]) => {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setFileStates(createInitialState(files));

      let completed = false;

      await uploadDocuments(
        files,
        (event) => {
          console.log(event);
          if (event.type === "complete") {
            completed = true;
            queryClient.setQueryData(DOCUMENTS_QUERY_KEY, event.data.documents);
          } else {
            setFileStates((prev) => applyEvent(prev, event));
          }
        },
        controller.signal,
      );

      if (!completed) {
        throw new Error("The connection closed before processing finished.");
      }
    },
  });

  const { reset } = mutation;

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
    setFileStates({});
    reset();
  }, [reset]);

  return {
    files: Object.values(fileStates),
    status: mutation.status,
    errorMessage: mutation.error?.message,
    upload: mutation.mutate,
    cancel,
  };
}
