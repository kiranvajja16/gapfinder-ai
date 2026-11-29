
import { useLocation, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import { CheckCircle, XCircle } from "lucide-react";

function QuizResults() {
  const { state } = useLocation();
  const results = state?.results || [];

  const correct = results.filter((item) => item.is_correct).length;
  const total = results.length;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <div className="flex">
        <Sidebar />

        <main className="min-w-0 flex-1 p-6">
          <h1 className="text-2xl font-bold">Quiz Results</h1>
          <p className="mt-1 text-slate-500">
            {state?.quizTitle || "Your diagnostic assessment"}
          </p>

          {total === 0 ? (
            <div className="mt-6 rounded-xl border bg-white p-6">
              <p>No quiz results found. Please complete a quiz first.</p>
              <Link className="mt-4 inline-block text-indigo-600" to="/quiz">
                Go to Quiz
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border bg-white p-5">
                  <p className="text-sm text-slate-500">Total Questions</p>
                  <h2 className="mt-2 text-3xl font-bold">{total}</h2>
                </div>

                <div className="rounded-xl border bg-white p-5">
                  <p className="text-sm text-slate-500">Correct Answers</p>
                  <h2 className="mt-2 text-3xl font-bold text-green-600">
                    {correct}
                  </h2>
                </div>

                <div className="rounded-xl border bg-white p-5">
                  <p className="text-sm text-slate-500">Accuracy</p>
                  <h2 className="mt-2 text-3xl font-bold text-indigo-600">
                    {accuracy}%
                  </h2>
                </div>
              </div>

              <section className="mt-8 space-y-4">
                <h2 className="text-lg font-semibold">Answer Review</h2>

                {results.map((item, index) => (
                  <div key={item.question_id || index} className="rounded-xl border bg-white p-5">
                    <div className="flex items-center gap-2">
                      {item.is_correct ? (
                        <CheckCircle className="text-green-600" />
                      ) : (
                        <XCircle className="text-red-600" />
                      )}
                      <h3 className="font-semibold">
                        Question {index + 1}: {item.is_correct ? "Correct" : "Incorrect"}
                      </h3>
                    </div>

                    <p className="mt-3 text-sm">
                      Your answer: {item.selected_answer}
                    </p>
                    <p className="mt-1 text-sm">
                      Correct answer: {item.correct_answer}
                    </p>
                    <p className="mt-3 text-sm text-slate-600">
                      {item.explanation}
                    </p>

                    {item.source_filename && (
                      <p className="mt-2 text-xs text-slate-500">
                        Source: {item.source_filename}
                        {item.source_page ? `, Page ${item.source_page}` : ""}
                      </p>
                    )}
                  </div>
                ))}
              </section>

              <Link
                to="/knowledge-gaps"
                className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-3 text-white"
              >
                View Knowledge Gaps
              </Link>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default QuizResults;
