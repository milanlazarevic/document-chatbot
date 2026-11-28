export interface UploadedDocument {
  id: string;
  name: string;
  pageCount: number;
  sizeBytes: number;
}

export type UploadStage = "uploading" | "parsing" | "indexing";

export interface ProgressEventData {
  fileName: string;
  stage: UploadStage;
  percent: number;
}

export interface UploadErrorEventData {
  fileName: string;
  message: string;
}

export interface CompleteEventData {
  documents: UploadedDocument[];
}

export type UploadEvent =
  | { type: "progress"; data: ProgressEventData }
  | { type: "document_ready"; data: UploadedDocument }
  | { type: "error"; data: UploadErrorEventData }
  | { type: "complete"; data: CompleteEventData };
