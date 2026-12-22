import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-semibold">This board doesn&apos;t exist</h1>
      <p className="text-sm text-gray-600">
        Board names can only use lowercase letters, numbers and dashes.
      </p>
      <Link href="/" className="text-sm font-medium text-accent underline">
        Open the default board
      </Link>
    </main>
  );
}
