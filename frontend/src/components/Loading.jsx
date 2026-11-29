
function Loading({ message = "Loading..." }) {
  return (
    <div className="flex min-h-40 items-center justify-center gap-3 text-indigo-600">
      <div className="h-6 w-6 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
}

export default Loading;
