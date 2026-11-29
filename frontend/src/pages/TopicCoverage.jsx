
import { useEffect, useState } from "react";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Loading from "../components/Loading";

function TopicCoverage() {
  const [topics, setTopics] = useState([]);
  const [coverage, setCoverage] = useState({});
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(null);
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      const [topicResponse, mappingResponse] = await Promise.all([
        api.get("/topics"),
        api.get("/topic-mappings"),
      ]);

      setTopics(topicResponse.data);

      const mapped = {};
      mappingResponse.data.forEach((item) => {
        mapped[item.topic_id] = item;
      });
      setCoverage(mapped);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load topic coverage.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const analyzeTopic = async (topic) => {
    setAnalyzing(topic.id);
    setError("");

    try {
      await api.post(`/topics/${topic.id}/analyze`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.detail || "Topic analysis failed.");
    } finally {
      setAnalyzing(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1 p-6">
          <h1 className="text-2xl font-bold">Topic Coverage Analysis</h1>
          <p className="mt-1 text-slate-500">
            Analyze how well your uploaded materials cover each topic.
          </p>

          {error && <p className="mt-4 text-red-600">{error}</p>}

          {loading ? (
            <Loading />
          ) : topics.length === 0 ? (
            <p className="mt-6 text-slate-500">Add topics to begin analysis.</p>
          ) : (
            <div className="mt-6 space-y-4">
              {topics.map((topic) => {
                const result = coverage[topic.id];

                return (
                  <div key={topic.id} className="rounded-xl border bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-semibold">{topic.name}</h2>
                        <p className="text-sm text-slate-500">{topic.subject}</p>
                      </div>

                      <button
                        onClick={() => analyzeTopic(topic)}
                        disabled={analyzing === topic.id}
                        className="rounded-lg bg-indigo-600 px-4 py-2 text-white disabled:opacity-60"
                      >
                        {analyzing === topic.id ? "Analyzing..." : "Analyze with AI"}
                      </button>
                    </div>

                    {result && (
                      <div className="mt-4 rounded-lg bg-slate-50 p-4">
                        <p className="text-sm">
                          Coverage: <strong>{result.coverage_status}</strong>
                        </p>
                        <p className="mt-1 text-sm">
                          Confidence: {result.confidence_score ?? 0}%
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Document: {result.document_name}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default TopicCoverage;
