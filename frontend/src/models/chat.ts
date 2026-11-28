export type Source = {
  file: string;
  page: number;
  text: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

export type ChatResponse = {
  answer: string;
  sources: Source[];
};
