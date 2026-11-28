import type { ChatMessage } from "../models/chat";

function MessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-br-md bg-green-300 px-4 py-3 text-sm leading-relaxed text-slate-900 shadow-sm">
          {message.content}
        </p>
      </div>
    );
  }

  return (
    <div className="flex justify-start gap-3">
      <div
        aria-hidden="true"
        className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm"
      >
        ✨
      </div>
      <div className="max-w-[85%]">
        <p className="whitespace-pre-line rounded-2xl rounded-tl-md bg-white px-4 py-3 text-sm leading-relaxed text-slate-800 shadow-sm ring-1 ring-slate-200/80">
          {message.content}
        </p>
        {message.sources && message.sources.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {message.sources.map((source) => (
              <span
                key={`${source.file}-${source.page}`}
                className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-slate-700"
              >
                <span className="max-w-60 truncate">{source.text}</span>
                📄 <span className="max-w-40 truncate">{source.file}</span>
                <span className="text-slate-500">p. {source.page}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default MessageBubble;
