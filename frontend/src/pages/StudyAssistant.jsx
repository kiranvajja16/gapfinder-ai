
import { useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { Send, Bot, User } from "lucide-react";

function StudyAssistant() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I'm your GapFinder AI study assistant. Ask me anything about your uploaded study materials.",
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
      { role: "user", content: text },
    ]);
    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await api.post("/chat/ask", {
        question: text,
      });

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: response.data.answer || response.data.response || "No answer received.",
          sources: response.data.sources || [],
        },
      ]);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to get an AI response.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="flex">
        <Sidebar />

        <main className="flex min-h-[calc(100vh-65px)] min-w-0 flex-1 flex-col p-6">
          <h1 className="text-2xl font-bold">AI Study Assistant</h1>
          <p className="mt-1 text-slate-500">
            Ask questions and learn from your uploaded study materials.
          </p>

          <div className="mt-6 flex-1 space-y-4 overflow-y-auto rounded-xl border bg-white p-5">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {message.role === "assistant" && (
                  <Bot className="mt-1 shrink-0 text-indigo-600" />
                )}

                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-xl p-4 text-sm ${
                    message.role === "user"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {message.content}

                  {message.sources?.length > 0 && (
                    <div className="mt-3 border-t border-slate-300 pt-2 text-xs">
                      <strong>Sources:</strong>
                      {message.sources.map((source, sourceIndex) => (
                        <p key={sourceIndex}>
                          {typeof source === "string"
                            ? source
                            : `${source.filename || source.source || "Document"}${source.page_number ? `, Page ${source.page_number}` : ""}`}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {message.role === "user" && (
                  <User className="mt-1 shrink-0 text-indigo-600" />
                )}
              </div>
            ))}

            {loading && (
              <p className="text-sm text-slate-500">AI is thinking...</p>
            )}
          </div>

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

          <form onSubmit={sendMessage} className="mt-4 flex gap-3">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question about your study materials..."
              className="min-w-0 flex-1 rounded-lg border bg-white p-3 outline-none focus:border-indigo-500"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="rounded-lg bg-indigo-600 px-5 text-white disabled:opacity-50"
            >
              <Send size={20} />
            </button>
          </form>
        </main>
      </div>
    </div>
  );
}

export default StudyAssistant;
