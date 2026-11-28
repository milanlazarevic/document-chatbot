import { api } from "./axios";
import { END_POINTS } from "./paths";
import type { ChatResponse } from "../models/chat";
import type { UploadEvent } from "../models/documents";
import { readSse } from "./sse";

export async function sendChatMessage(message: string): Promise<ChatResponse> {
  const response = await api.post<ChatResponse>(END_POINTS.chat, { message });
  return response.data;
}

export async function clearDocumentIndex(): Promise<void> {
  await api.delete(END_POINTS.documentIndex);
}

const UPLOAD_EVENT_TYPES: readonly string[] = [
  "progress",
  "document_ready",
  "error",
  "complete",
];

export async function uploadDocuments(
  files: File[],
  onEvent: (event: UploadEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  const formData = new FormData();
  files.forEach((file) => formData.append("files", file));

  const response = await fetch(
    `${import.meta.env.VITE_APP_BACKEND_URL}${END_POINTS.documents}`,
    {
      method: "POST",
      body: formData,
      headers: { Accept: "text/event-stream" },
      signal,
    },
  );

  if (!response.ok || !response.body) {
    throw new Error(`Upload failed with status ${response.status}`);
  }

  for await (const { event, data } of readSse(response.body)) {
    if (UPLOAD_EVENT_TYPES.includes(event)) {
      onEvent({ type: event, data: JSON.parse(data) } as UploadEvent);
    }
  }
}
