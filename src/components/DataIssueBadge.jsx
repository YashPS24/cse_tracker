import { AlertTriangle } from 'lucide-react'

/** Warning for companies whose built-in figures failed the data check. `full` shows the explanation. */
export default function DataIssueBadge({ issue, full = false }) {
  if (!issue) return null
  if (full) {
    return (
      <div className="mb-3 text-xs bg-cse-warn/10 text-cse-warn border border-cse-warn/30 rounded p-2.5 flex items-start gap-2">
        <AlertTriangle size={14} className="shrink-0 mt-px" />
        <span><strong>{issue.label}, not ranked.</strong> {issue.detail} Don't rely on the financial figures, ratios or calculators for this company.</span>
      </div>
    )
  }
  return (
    <span title={issue.detail} className="inline-flex items-center gap-1 mt-1 text-[10px] px-1.5 py-px rounded border whitespace-nowrap text-cse-warn border-cse-warn/40 bg-cse-warn/10">
      <AlertTriangle size={10} /> {issue.label}
    </span>
  )
}
