import { Star } from "lucide-react";

export default function StarRating({ value = 0, onChange, size = 18, readOnly = false, testId }) {
  return (
    <div className="flex items-center gap-0.5" data-testid={testId}>
      {[1,2,3,4,5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={readOnly}
          onClick={() => !readOnly && onChange && onChange(n)}
          className={`transition-transform ${readOnly ? '' : 'hover:scale-125 cursor-pointer'}`}
        >
          <Star
            size={size}
            className={n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300"}
          />
        </button>
      ))}
    </div>
  );
}
