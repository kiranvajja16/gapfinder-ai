
import { useState } from "react";
import api from "../services/api";
import { Send, Bot, User, BookOpen } from "lucide-react";

function StudyAssistant() {
  const [question, setQuestion] = useState("");

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm your GapFinder AI study assistant. Ask me anything about your uploaded study materials.",
      sources: [],
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendMessage = async (e) => {
    e.preventDefault();

    const text = question.trim();

    if (!text || loading) return;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: text,
        sources: [],
      },
    ]);

    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/chat/ask", {
        question: text,
      });

      const data = response.data || {};

      const answer =
        data.answer ||
        data.response ||
        data.message ||
        "No answer received from AI.";

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            typeof answer === "string"
              ? answer
              : JSON.stringify(answer, null, 2),
          sources: Array.isArray(data.sources)
            ? data.sources
            : [],
        },
      ]);
    } catch (err) {
      console.error("Study Assistant error:", err);

      setError(
        err.response?.data?.detail ||
          "Unable to get an AI response. Please check your backend."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mx-auto flex max-w-6xl flex-col">

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-100 p-3">
              <Bot size={28} className="text-indigo-600" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                AI Study Assistant
              </h1>
              <p className="text-sm text-slate-500">
                Your personal AI learning companion
              </p>
            </div>
          </div>

          <p className="mt-4 text-slate-600">
            Ask questions and understand concepts using your uploaded study materials.
          </p>
        </div>

        {/* Chat area */}
        <div className="flex min-h-[450px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Chat header */}
          <div className="flex items-center gap-3 border-b p-4">
            <div className="rounded-full bg-indigo-100 p-2">
              <BookOpen className="text-indigo-600" size={20} />
            </div>

            <div>
              <p className="font-semibold text-slate-800">
                GapFinder AI Assistant
              </p>
              <p className="text-xs text-green-600">
                Ready to help you learn
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-5 overflow-y-auto p-4 md:p-6">

            {messages.map((message, index) => {
              const sources = Array.isArray(message.sources)
                ? message.sources
                : [];

              return (
                <div
                  key={index}
                  className={`flex gap-3 ${
                    message.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="h-fit rounded-full bg-indigo-100 p-2">
                      <Bot size={18} className="text-indigo-600" />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl p-4 text-sm leading-6 ${
                      message.role === "user"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    {typeof message.content === "string"
                      ? message.content
                      : JSON.stringify(message.content)}

                    {/* Sources */}
                    {sources.length > 0 && (
                      <div className="mt-4 border-t border-slate-300 pt-3">
                        <p className="mb-2 font-semibold">
                          Sources
                        </p>

                        {sources.map((source, sourceIndex) => (
                          <p
                            key={sourceIndex}
                            className="text-xs"
                          >
                            {typeof source === "string"
                              ? source
                              : `${
                                  source.filename ||
                                  source.source ||
                                  "Study document"
                                }${
                                  source.page_number
                                    ? ` - Page ${source.page_number}`
                                    : ""
                                }`}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {message.role === "user" && (
                    <div className="h-fit rounded-full bg-indigo-100 p-2">
                      <User size={18} className="text-indigo-600" />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Loading */}
            {loading && (
              <div className="flex items-center gap-3 text-sm text-slate-500">
                <Bot size={20} className="text-indigo-600" />
                AI is thinking...
              </div>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="mx-4 mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={sendMessage}
            className="flex gap-3 border-t bg-white p-4"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask anything about your study materials..."
              className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={18} />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>

        <p className="mt-3 text-center text-xs text-slate-400">
          GapFinder AI uses your uploaded study materials to help answer questions.
        </p>
      </div>
    </div>
  );
}

export default StudyAssistant;
