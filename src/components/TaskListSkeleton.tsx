export function TaskListSkeleton() {
  return (
    <div role="status" className="w-full shrink-0 space-y-2 animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Loading tasks</span>
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <div key={row} aria-hidden="true" className="h-16 rounded-2xl bg-control" />
      ))}
    </div>
  );
}
