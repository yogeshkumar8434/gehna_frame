/** Placeholder while a form that reads the URL hydrates. */
export function FormSkeleton({ rows = 2 }: { rows?: number }) {
  return (
    <div aria-hidden className="flex animate-pulse flex-col gap-5 motion-reduce:animate-none">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i}>
          <div className="h-4 w-20 rounded-sm bg-obsidian/10" />
          <div className="mt-2 h-12 rounded-sm bg-obsidian/5" />
        </div>
      ))}
      <div className="h-12 rounded-sm bg-obsidian/15" />
    </div>
  );
}
