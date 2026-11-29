
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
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
    const fetchTopics = async () => {
      try {
        const response = await api.get("/topics");

        const topicData = Array.isArray(response.data)
          ? response.data
          : response.data?.topics;

        if (!Array.isArray(topicData)) {
          throw new Error("Invalid topics response from server.");
        }

        setTopics(topicData);

        if (topicData.length > 0) {
          setTopicId(String(topicData[0].id));
        }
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

    fetchTopics();
  }, []);

  const generateQuiz = async () => {
    if (!topicId) {
      setError("Please select a topic first.");
      return;
    }

    setGenerating(true);
    setError("");
    setQuiz(null);
    setAnswers({});

    try {
      const response = await api.post("/quizzes/generate", {
        topic_id: Number(topicId),
        number_of_questions: 5,
      });

      const data = response.data;

      if (!Array.isArray(data.questions)) {
        throw new Error("The server returned an invalid quiz.");
      }

      const normalizedQuestions = data.questions.map((question) => ({
        id: question.question_id,
        question_text: question.question,
        options: question.options || {},
        source: question.source,
      }));

      setQuiz({
        quiz_id: data.quiz_id,
        title: `${data.topic || "Topic"} Diagnostic Quiz`,
        questions: normalizedQuestions,
      });

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Quiz generation failed."
      );
    } finally {
      setGenerating(false);
    }
  };

  const selectAnswer = (questionId, answer) => {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: answer,
    }));
  };

  const submitQuiz = async () => {
    if (!quiz) return;

    const unanswered = quiz.questions.some(
      (question) => !answers[question.id]
    );

    if (unanswered) {
      setError("Please answer every question before submitting.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const results = [];

      for (const question of quiz.questions) {
        const response = await api.post(
          `/quizzes/${quiz.quiz_id}/submit`,
          {
            question_id: question.id,
            selected_answer: answers[question.id],
          }
        );

        results.push(response.data);
      }

      navigate("/quiz-results", {
        state: {
          results,
          quizTitle: quiz.title,
        },
      });

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Quiz submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-full">
      <h1 className="text-2xl font-bold text-slate-800">
        Diagnostic Quiz
      </h1>

      <p className="mt-1 text-slate-500">
        Test your understanding using AI-generated questions.
      </p>

      {error && (
        <div className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <Loading />
      ) : (
        <>
          <div className="mt-6 rounded-xl border bg-white p-5 shadow-sm">
            <label className="mb-2 block font-medium text-slate-700">
              Choose a topic
            </label>

            {topics.length > 0 ? (
              <>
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
                  className="mt-4 rounded-lg bg-indigo-600 px-5 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {generating
                    ? "Generating with AI..."
                    : "Generate Diagnostic Quiz"}
                </button>
              </>
            ) : (
              <p className="text-slate-500">
                No topics found. Please add topics before generating a quiz.
              </p>
            )}
          </div>

          {quiz && (
            <div className="mt-6 space-y-5">
              <div>
                <h2 className="text-xl font-semibold text-slate-800">
                  {quiz.title}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {quiz.questions.length} questions
                </p>
              </div>

              {quiz.questions.map((question, index) => (
                <div
                  key={question.id}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                  <h3 className="font-semibold text-slate-800">
                    {index + 1}. {question.question_text}
                  </h3>

                  <div className="mt-4 space-y-3">
                    {Object.entries(question.options).map(
                      ([key, value]) => (
                        <label
                          key={key}
                          className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition ${
                            answers[question.id] === key
                              ? "border-indigo-500 bg-indigo-50"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${question.id}`}
                            value={key}
                            checked={answers[question.id] === key}
                            onChange={() =>
                              selectAnswer(question.id, key)
                            }
                          />

                          <span className="text-slate-700">
                            <strong>{key}.</strong> {String(value)}
                          </span>
                        </label>
                      )
                    )}
                  </div>
                </div>
              ))}

              <button
                onClick={submitQuiz}
                disabled={submitting || quiz.questions.length === 0}
                className="rounded-lg bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit Quiz"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default Quiz;
