import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import MessageBubble from "../components/MessageBubble";
import SendIcon from "../components/SendIcon";
import TypingBubble from "../components/TypingBubble";
import {
  useClearDocumentIndex,
  useSendChatMessage,
} from "../hooks/useChatActions";
import type { ChatMessage } from "../models/chat";

const SUGGESTIONS = [
  "Summarize the key points",
  "What are the main conclusions?",
  "List the important dates",
  "Explain the methodology",
];

let messageCounter = 0;
const nextId = () => `msg-${++messageCounter}`;

function Chat() {
  const navigate = useNavigate();
  const location = useLocation();
  const documents: string[] =
    (location.state as { documents?: string[] } | null)?.documents ?? [];
  const chatMutation = useSendChatMessage();
  const clearIndexMutation = useClearDocumentIndex();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [clearError, setClearError] = useState<string | null>(null);
  const isLoading = chatMutation.isPending;
  const isClearing = clearIndexMutation.isPending;

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    el?.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, isLoading]);

  useEffect(() => {
    if (!isLoading) textareaRef.current?.focus();
  }, [isLoading]);

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text || isLoading || isClearing) return;

    setMessages((prev) => [
      ...prev,
      { id: nextId(), role: "user", content: text },
    ]);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    chatMutation.mutate(text, {
      onSuccess: ({ answer, sources }) => {
        setMessages((prev) => [
          ...prev,
          { id: nextId(), role: "assistant", content: answer, sources },
        ]);
      },
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    send(input);
  };

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(event.target.value);
    const el = event.currentTarget;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send(input);
    }
  };

  const handleNewSession = async () => {
    setClearError(null);
    try {
      await clearIndexMutation.mutateAsync();
      navigate("/");
    } catch (error) {
      setClearError(
        error instanceof Error
          ? error.message
          : "Unable to clear the document index.",
      );
    }
  };

  return (
    <section className="mx-auto flex h-dvh w-full max-w-2xl flex-col px-4">
      <header className="flex items-start justify-between gap-4 pt-6 pb-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-primary-700 sm:text-3xl">
            Chat with your documents
          </h1>
          <p className="mt-1 truncate text-sm text-slate-600">
            {documents.length > 0
              ? `Asking about ${
                  documents.length === 1
                    ? documents[0]
                    : `${documents.length} documents`
                }`
              : "Ask anything about the files you uploaded."}
          </p>
        </div>
        <button
          type="button"
          onClick={handleNewSession}
          disabled={isLoading || isClearing}
          className="shrink-0 cursor-pointer hover:bg-gray-200 rounded-full border-2 border-primary-500 px-4 py-2 text-sm font-bold text-primary-700 transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-300 disabled:cursor-wait disabled:opacity-60"
        >
          {isClearing
            ? "Clearing documents…"
            : isLoading
              ? "Waiting for response…"
              : "+ New session"}
        </button>
      </header>

      {clearError && (
        <p role="alert" className="mb-4 text-sm text-red-700">
          Could not start a new session: {clearError}
        </p>
      )}

      {documents.length > 1 && (
        <ul className="mb-4 flex flex-wrap gap-2">
          {documents.map((name) => (
            <li
              key={name}
              className="max-w-56 truncate rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700"
            >
              📄 {name}
            </li>
          ))}
        </ul>
      )}

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pb-4"
      >
        {messages.length === 0 && !isLoading ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-2xl">
              💬
            </div>
            <p className="text-lg font-bold text-primary-700">
              Ask your first question
            </p>
            <p className="max-w-sm text-sm text-slate-600">
              I'll search the documents you uploaded and answer with the closest
              matching passage.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  disabled={isClearing}
                  className="rounded-full border cursor-pointer hover:bg-gray-200 border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-300"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))
        )}

        {isLoading && <TypingBubble />}
        {chatMutation.isError && (
          <p role="alert" className="text-sm text-red-700">
            Unable to get a response: {chatMutation.error.message}
          </p>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-100 pt-4 pb-6"
      >
        <div className="flex items-end gap-2 rounded-2xl bg-white p-2 ring-1 ring-slate-200 transition focus-within:ring-2 focus-within:ring-primary-300">
          <label htmlFor="chat-input" className="sr-only">
            Your message
          </label>
          <textarea
            id="chat-input"
            ref={textareaRef}
            rows={1}
            value={input}
            disabled={isLoading || isClearing}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={
              isClearing
                ? "Starting a new session…"
                : isLoading
                  ? "Waiting for the answer…"
                  : "Ask anything about your documents…"
            }
            className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2.5 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isLoading || isClearing || input.trim().length === 0}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white transition hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-300 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
          >
            <SendIcon />
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-slate-400">
          Answers come from your uploaded documents · Enter to send, Shift +
          Enter for a new line
        </p>
      </form>
    </section>
  );
}

export default Chat;
