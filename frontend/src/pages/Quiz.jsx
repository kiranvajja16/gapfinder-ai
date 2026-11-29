
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Loading from "../components/Loading";

function Quiz() {
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [topicId, setTopicId] = useState("");
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/topics")
      .then((response) => {
        setTopics(response.data);
        if (response.data.length > 0) {
          setTopicId(String(response.data[0].id));
        }
      })
      .catch((err) => {
        setError(err.response?.data?.detail || "Unable to load topics.");
      })
      .finally(() => setLoading(false));
  }, []);

  const generateQuiz = async () => {
    if (!topicId) return;

    setGenerating(true);
    setError("");
    setQuiz(null);
    setAnswers({});

    try {
      const response = await api.post("/quizzes/generate", {
        topic_id: Number(topicId),
      });
      setQuiz(response.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Quiz generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const submitQuiz = async () => {
    if (!quiz) return;

    if (quiz.questions.some((q) => !answers[q.id])) {
      setError("Please answer every question before submitting.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const results = [];

      for (const question of quiz.questions) {
        const response = await api.post(`/quizzes/${quiz.quiz_id}/submit`, {
          question_id: question.id,
          selected_answer: answers[question.id],
        });
        results.push(response.data);
      }

      navigate("/quiz-results", {
        state: { results, quizTitle: quiz.title },
      });
    } catch (err) {
      setError(err.response?.data?.detail || "Quiz submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1 p-6">
          <h1 className="text-2xl font-bold">Diagnostic Quiz</h1>
          <p className="mt-1 text-slate-500">
            Test your understanding using AI-generated questions.
          </p>

          {loading ? (
            <Loading />
          ) : (
            <>
              <div className="mt-6 rounded-xl border bg-white p-5">
                <label className="mb-2 block font-medium">Choose a topic</label>
                <select
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  className="w-full rounded-lg border p-3"
                >
                  {topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.subject} - {topic.name}
                    </option>
                  ))}
                </select>

                <button
                  onClick={generateQuiz}
                  disabled={!topicId || generating}
                  className="mt-4 rounded-lg bg-indigo-600 px-5 py-3 text-white disabled:opacity-60"
                >
                  {generating ? "Generating with AI..." : "Generate Diagnostic Quiz"}
                </button>
              </div>

              {quiz && (
                <div className="mt-6 space-y-5">
                  <h2 className="text-xl font-semibold">{quiz.title}</h2>

                  {quiz.questions.map((question, index) => (
                    <div key={question.id} className="rounded-xl border bg-white p-5">
                      <h3 className="font-semibold">
                        {index + 1}. {question.question_text}
                      </h3>

                      <div className="mt-4 space-y-3">
                        {Object.entries(question.options).map(([key, value]) => (
                          <label
                            key={key}
                            className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-slate-50"
                          >
                            <input
                              type="radio"
                              name={`question-${question.id}`}
                              value={key}
                              checked={answers[question.id] === key}
                              onChange={() =>
                                setAnswers({ ...answers, [question.id]: key })
                              }
                            />
                            <span>{key}. {value}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={submitQuiz}
                    disabled={submitting}
                    className="rounded-lg bg-green-600 px-6 py-3 font-semibold text-white disabled:opacity-60"
                  >
                    {submitting ? "Submitting..." : "Submit Quiz"}
                  </button>
                </div>
              )}
            </>
          )}

          {error && <p className="mt-4 text-red-600">{error}</p>}
        </main>
      </div>
    </div>
  );
}

export default Quiz;
