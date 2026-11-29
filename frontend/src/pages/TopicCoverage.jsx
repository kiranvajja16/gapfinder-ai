
import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "../components/Loading";

function TopicCoverage() {
  const [topics, setTopics] = useState([]);
  const [coverage, setCoverage] = useState({});
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = async () => {
    try {
      setError("");

      const [topicResponse, mappingResponse] = await Promise.all([
        api.get("/topics"),
        api.get("/topic-mappings"),
      ]);

      // Extract topics from backend response
      const topicData = topicResponse.data;
      const topicList = Array.isArray(topicData)
        ? topicData
        : topicData?.topics;

      if (!Array.isArray(topicList)) {
        throw new Error("Invalid topics response from server.");
      }

      setTopics(topicList);

      // Handle mapping response
      const mappingData = mappingResponse.data;
      const mappingList = Array.isArray(mappingData)
        ? mappingData
        : mappingData?.mappings || mappingData?.items || [];

      if (!Array.isArray(mappingList)) {
        throw new Error("Invalid topic mappings response.");
      }

      const mapped = {};

      mappingList.forEach((item) => {
        mapped[item.topic_id] = item;
      });

      setCoverage(mapped);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load topic coverage."
      );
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
    setMessage("");

    try {
      await api.post(`/topics/${topic.id}/analyze`);

      setMessage(`Analysis completed for ${topic.name}.`);

      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Topic analysis failed."
      );
    } finally {
      setAnalyzing(null);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800">
        Topic Coverage Analysis
      </h1>

      <p className="mt-1 text-slate-500">
        Analyze how well your uploaded materials cover each topic.
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-red-600">
          {error}
        </p>
      )}

      {message && (
        <p className="mt-4 rounded-lg bg-green-50 p-3 text-green-700">
          {message}
        </p>
      )}

      {loading ? (
        <Loading message="Loading topic coverage..." />
      ) : topics.length === 0 ? (
        <div className="mt-6 rounded-xl border bg-white p-6">
          <p className="text-slate-500">
            No topics found. Add topics before starting coverage analysis.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {topics.map((topic) => {
            const result = coverage[topic.id];

            return (
              <div
                key={topic.id}
                className="rounded-xl border bg-white p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-slate-800">
                      {topic.name}
                    </h2>

                    <p className="text-sm text-slate-500">
                      {topic.subject}
                    </p>
                  </div>

                  <button
                    onClick={() => analyzeTopic(topic)}
                    disabled={analyzing !== null}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    {analyzing === topic.id
                      ? "Analyzing..."
                      : "Analyze with AI"}
                  </button>
                </div>

                {result ? (
                  <div className="mt-4 rounded-lg bg-slate-50 p-4">
                    <p className="text-sm">
                      Coverage:{" "}
                      <strong>
                        {result.coverage_status ?? "Not available"}
                      </strong>
                    </p>

                    <p className="mt-1 text-sm">
                      Confidence: {result.confidence_score ?? 0}%
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Document: {result.document_name ?? "Not available"}
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-400">
                    Not analyzed yet. Click Analyze with AI to begin.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TopicCoverage;
