
import { useCallback, useEffect, useRef, useState } from "react";
import api from "../services/api";
import Loading from "../components/Loading";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";

function Documents() {
  const [file, setFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");

  const fileInputRef = useRef(null);

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setListError("");

    try {
      const response = await api.get("/documents");
      setDocuments(response.data?.documents || []);
    } catch (err) {
      setListError(
        err.response?.data?.detail || "Unable to load documents."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];

    setError("");
    setMessage("");
    setProgress(0);

    if (!selectedFile) {
      setFile(null);
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF file.");
      setFile(null);
      e.target.value = "";
      return;
    }

    if (selectedFile.size > 15 * 1024 * 1024) {
      setError("PDF size must be less than 15 MB.");
      setFile(null);
      e.target.value = "";
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!file) {
      setError("Please select a PDF file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setUploading(true);
    setProgress(0);
    setError("");
    setMessage("");

    try {
      const response = await api.post(
        "/documents/upload",
        formData,
        {
          onUploadProgress: (event) => {
            if (event.total) {
              const percentage = Math.round(
                (event.loaded * 100) / event.total
              );
              setProgress(percentage);
            }
          },
        }
      );

      setMessage(
        response.data?.message ||
          "Document uploaded and processed successfully."
      );

      setFile(null);
      setProgress(100);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await fetchDocuments();
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Document upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-6xl">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Study Documents
          </h1>
          <p className="mt-1 text-slate-500">
            Upload your syllabus, textbooks and study materials.
          </p>
        </div>

        {/* Upload Section */}
        <form
          onSubmit={handleUpload}
          className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-3">
            <Upload className="text-indigo-600" size={25} />
            <h2 className="text-lg font-semibold text-slate-800">
              Upload PDF
            </h2>
          </div>

          <div className="mt-5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
              disabled={uploading}
              className="block w-full cursor-pointer rounded-lg border border-slate-300 p-3 text-sm file:mr-4 file:rounded-md file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
            />
          </div>

          {/* Selected File */}
          {file && (
            <div className="mt-4 flex items-center gap-3 rounded-lg border border-indigo-100 bg-indigo-50 p-4">
              <FileText className="shrink-0 text-indigo-600" size={25} />

              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-800">
                  {file.name}
                </p>
                <p className="text-sm text-slate-500">
                  {formatFileSize(file.size)}
                </p>
              </div>

              <CheckCircle className="shrink-0 text-green-600" size={20} />
            </div>
          )}

          {/* Upload Progress */}
          {uploading && (
            <div className="mt-5">
              <div className="mb-2 flex justify-between text-sm">
                <span className="font-medium text-indigo-700">
                  {progress >= 100
                    ? "Upload complete. Processing PDF..."
                    : "Uploading PDF..."}
                </span>

                <span className="text-slate-500">{progress}%</span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="mt-2 text-xs text-slate-500">
                Please keep this page open while your document is being processed.
              </p>
            </div>
          )}

          {/* Success Message */}
          {message && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              <CheckCircle size={19} className="shrink-0" />
              <span>{message}</span>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              <AlertCircle size={19} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!file || uploading}
            className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload size={18} />
            {uploading ? "Processing..." : "Upload Document"}
          </button>
        </form>

        {/* Uploaded Documents */}
        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-800">
              Uploaded Documents
            </h2>

            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
              {documents.length} Documents
            </span>
          </div>

          {loading ? (
            <div className="mt-5">
              <Loading message="Loading documents..." />
            </div>
          ) : listError ? (
            <p className="mt-5 text-sm text-red-600">{listError}</p>
          ) : documents.length === 0 ? (
            <div className="mt-6 py-8 text-center">
              <FileText
                size={42}
                className="mx-auto text-slate-300"
              />
              <p className="mt-3 font-medium text-slate-600">
                No documents uploaded yet.
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Upload your first PDF to get started.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {documents.map((doc, index) => (
                <div
                  key={`${doc.filename}-${index}`}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 p-4"
                >
                  <div className="rounded-lg bg-indigo-50 p-3">
                    <FileText className="text-indigo-600" size={23} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-800">
                      {doc.filename}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {doc.total_pages} pages · {doc.total_chunks} chunks
                    </p>
                  </div>

                  <CheckCircle
                    className="shrink-0 text-green-600"
                    size={20}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Documents;
