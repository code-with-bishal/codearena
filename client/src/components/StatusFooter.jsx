export default function StatusFooter() {
  return (
    <div className="flex h-7 items-center justify-between border-t border-border-subtle bg-surface-1 px-4 font-mono text-[11px] text-ink-muted">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-tone-success" />
        <span className="text-ink-secondary">All systems operational</span>
      </div>
      <span>ap-south-1 · Judge0 CE</span>
    </div>
  );
}
