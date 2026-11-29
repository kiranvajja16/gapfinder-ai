
import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "../components/Loading";
import { BookOpen, Plus } from "lucide-react";

function Topics() {
  const [topics, setTopics] = useState([]);

  const [form, setForm] = useState({
    subject: "",
    name: "",
    description: "",
    exam_weightage: 1,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchTopics = async () => {
    try {
      setError("");

      const response = await api.get("/topics");

      // Backend returns { total_topics, topics }
      const topicList = Array.isArray(response.data)
        ? response.data
        : response.data?.topics;

      if (!Array.isArray(topicList)) {
        throw new Error("Invalid topics response from server.");
      }

      setTopics(topicList);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load topics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTopics();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await api.post("/topics", {
        ...form,
        exam_weightage: Number(form.exam_weightage),
      });

      setMessage("Topic added successfully!");

      setForm({
        subject: "",
        name: "",
        description: "",
        exam_weightage: 1,
      });

      await fetchTopics();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to add topic."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800">
        Topics
      </h1>

      <p className="mt-1 text-slate-500">
        Organize your subjects and syllabus topics.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-xl border bg-white p-6"
      >
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <Plus size={20} />
          Add New Topic
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <input
            required
            placeholder="Subject name"
            value={form.subject}
            onChange={(e) =>
              setForm({ ...form, subject: e.target.value })
            }
            className="rounded-lg border p-3"
          />

          <input
            required
            placeholder="Topic name"
            value={form.name}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
            className="rounded-lg border p-3"
          />

          <input
            type="number"
            min="0"
            step="0.1"
            placeholder="Exam weightage"
            value={form.exam_weightage}
            onChange={(e) =>
              setForm({
                ...form,
                exam_weightage: e.target.value,
              })
            }
            className="rounded-lg border p-3"
          />

          <input
            placeholder="Topic description"
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            className="rounded-lg border p-3"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="mt-4 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white disabled:opacity-60"
        >
          {saving ? "Adding..." : "Add Topic"}
        </button>

        {message && (
          <p className="mt-3 text-green-600">{message}</p>
        )}

        {error && (
          <p className="mt-3 text-red-600">{error}</p>
        )}
      </form>

      <section className="mt-8 rounded-xl border bg-white p-6">
        <h2 className="text-lg font-semibold">
          Your Topics ({topics.length})
        </h2>

        {loading ? (
          <Loading message="Loading topics..." />
        ) : error && topics.length === 0 ? (
          <p className="mt-4 text-red-600">{error}</p>
        ) : topics.length === 0 ? (
          <p className="mt-4 text-slate-500">
            No topics added yet.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {topics.map((topic) => (
              <div
                key={topic.id}
                className="rounded-lg border p-4"
              >
                <div className="flex items-center gap-2">
                  <BookOpen
                    className="text-indigo-600"
                    size={20}
                  />
                  <h3 className="font-semibold">
                    {topic.name}
                  </h3>
                </div>

                <p className="mt-2 text-sm text-slate-500">
                  Subject: {topic.subject}
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Weightage: {topic.exam_weightage}
                </p>

                {topic.description && (
                  <p className="mt-2 text-sm text-slate-600">
                    {topic.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Topics;
