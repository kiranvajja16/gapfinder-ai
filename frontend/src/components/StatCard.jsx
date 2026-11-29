
function StatCard({ title, value, description, icon: Icon }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        {Icon && <Icon size={22} className="text-indigo-600" />}
      </div>

      <h2 className="mt-3 text-3xl font-bold text-slate-800">
        {value ?? 0}
      </h2>

      {description && (
        <p className="mt-2 text-xs text-slate-500">{description}</p>
      )}
    </div>
  );
}

export default StatCard;
