import { useMutation } from "@tanstack/react-query";
import { clearDocumentIndex, sendChatMessage } from "../api/api";

export function useSendChatMessage() {
  return useMutation({
    mutationFn: sendChatMessage,
  });
}

export function useClearDocumentIndex() {
  return useMutation({
    mutationFn: clearDocumentIndex,
  });
}
