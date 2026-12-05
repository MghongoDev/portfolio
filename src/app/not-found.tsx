import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center px-6 py-32 text-center">
      <h1 className="font-display text-7xl font-bold tracking-tight text-paper">
        404<span className="text-accent">.</span>
        <span className="sr-only"> Page not found</span>
      </h1>
      <Link href="/" className="btn btn-ghost press mt-9">
        Back to home
      </Link>
    </div>
  );
}
