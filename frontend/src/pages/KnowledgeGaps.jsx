
import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Loading from "../components/Loading";
import { AlertTriangle, CheckCircle, MinusCircle } from "lucide-react";

function KnowledgeGaps() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/analytics/topic-performance")
      .then((response) => setTopics(response.data))
      .catch((err) => {
        setError(err.response?.data?.detail || "Unable to load knowledge gaps.");
      })
      .finally(() => setLoading(false));
  }, []);

  const getStatusStyle = (status) => {
    if (status === "Weak") return "bg-red-100 text-red-700";
    if (status === "Medium") return "bg-yellow-100 text-yellow-700";
    if (status === "Strong") return "bg-green-100 text-green-700";
    return "bg-slate-100 text-slate-600";
  };

  const getIcon = (status) => {
    if (status === "Weak") return <AlertTriangle className="text-red-600" />;
    if (status === "Strong") return <CheckCircle className="text-green-600" />;
    return <MinusCircle className="text-yellow-600" />;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1 p-6">
          <h1 className="text-2xl font-bold">Knowledge Gap Analysis</h1>
          <p className="mt-1 text-slate-500">
            Identify topics that need more attention.
          </p>

          {error && <p className="mt-4 text-red-600">{error}</p>}

          {loading ? (
            <Loading />
          ) : topics.length === 0 ? (
            <p className="mt-6 text-slate-500">
              Complete diagnostic quizzes to discover your knowledge gaps.
            </p>
          ) : (
            <div className="mt-6 space-y-4">
              {topics.map((topic) => (
                <div key={topic.topic_id} className="rounded-xl border bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {getIcon(topic.status)}
                      <div>
                        <h2 className="font-semibold">{topic.topic_name}</h2>
                        <p className="text-sm text-slate-500">{topic.subject}</p>
                      </div>
                    </div>

                    <span className={`rounded-full px-3 py-1 text-sm font-medium ${getStatusStyle(topic.status)}`}>
                      {topic.status}
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex justify-between text-sm">
                      <span className="text-slate-500">Accuracy</span>
                      <strong>{topic.accuracy ?? 0}%</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${Math.min(100, Math.max(0, topic.accuracy ?? 0))}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default KnowledgeGaps;
