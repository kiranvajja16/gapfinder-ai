
import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "../components/Loading";
import {
  AlertTriangle,
  CheckCircle,
  MinusCircle,
  BookOpen,
} from "lucide-react";

function KnowledgeGaps() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchPerformance = async () => {
      try {
        const response = await api.get("/analytics/topic-performance");

        const data = response.data;
        const performance = Array.isArray(data)
          ? data
          : data?.topic_performance;

        if (!Array.isArray(performance)) {
          throw new Error("Invalid topic performance response.");
        }

        setTopics(performance);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          err.message ||
          "Unable to load knowledge gaps."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPerformance();
  }, []);

  const getStatusStyle = (status) => {
    switch (status) {
      case "Weak":
        return "bg-red-100 text-red-700";
      case "Medium":
        return "bg-yellow-100 text-yellow-700";
      case "Strong":
        return "bg-green-100 text-green-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  };

  const getIcon = (status) => {
    switch (status) {
      case "Weak":
        return <AlertTriangle className="text-red-600" />;
      case "Strong":
        return <CheckCircle className="text-green-600" />;
      default:
        return <MinusCircle className="text-yellow-600" />;
    }
  };

  const weakCount = topics.filter(
    (topic) => topic.knowledge_level === "Weak"
  ).length;

  const mediumCount = topics.filter(
    (topic) => topic.knowledge_level === "Medium"
  ).length;

  const strongCount = topics.filter(
    (topic) => topic.knowledge_level === "Strong"
  ).length;

  return (
    <div className="min-h-full">
      <h1 className="text-2xl font-bold text-slate-800">
        Knowledge Gap Analysis
      </h1>

      <p className="mt-1 text-slate-500">
        Identify topics that need more attention.
      </p>

      {error && (
        <div className="mt-4 rounded-lg bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <Loading />
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border bg-white p-5">
              <p className="text-sm text-slate-500">Total Topics</p>
              <h2 className="mt-2 text-2xl font-bold">{topics.length}</h2>
            </div>

            <div className="rounded-xl border bg-white p-5">
              <p className="text-sm text-slate-500">Weak Topics</p>
              <h2 className="mt-2 text-2xl font-bold text-red-600">
                {weakCount}
              </h2>
            </div>

            <div className="rounded-xl border bg-white p-5">
              <p className="text-sm text-slate-500">Medium Topics</p>
              <h2 className="mt-2 text-2xl font-bold text-yellow-600">
                {mediumCount}
              </h2>
            </div>

            <div className="rounded-xl border bg-white p-5">
              <p className="text-sm text-slate-500">Strong Topics</p>
              <h2 className="mt-2 text-2xl font-bold text-green-600">
                {strongCount}
              </h2>
            </div>
          </div>

          {topics.length === 0 ? (
            <div className="mt-6 rounded-xl border bg-white p-8 text-center">
              <BookOpen className="mx-auto mb-3 text-slate-400" size={36} />
              <h2 className="font-semibold text-slate-700">
                No topics found
              </h2>
              <p className="mt-2 text-slate-500">
                Add syllabus topics to start tracking your knowledge gaps.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {topics.map((topic) => {
                const status = topic.knowledge_level || "Not Attempted";
                const accuracy = Math.min(
                  100,
                  Math.max(0, Number(topic.accuracy) || 0)
                );

                return (
                  <div
                    key={topic.topic_id}
                    className="rounded-xl border bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {getIcon(status)}

                        <div>
                          <h2 className="font-semibold text-slate-800">
                            {topic.topic}
                          </h2>
                          <p className="text-sm text-slate-500">
                            {topic.subject}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-sm font-medium ${getStatusStyle(status)}`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-500">Accuracy</span>
                        <strong>{accuracy}%</strong>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all"
                          style={{ width: `${accuracy}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-5 text-sm text-slate-500">
                      <span>
                        Questions: {topic.total_questions ?? 0}
                      </span>
                      <span>
                        Attempted: {topic.attempted ?? 0}
                      </span>
                      <span>
                        Correct: {topic.correct ?? 0}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default KnowledgeGaps;
