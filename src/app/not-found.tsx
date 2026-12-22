import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-semibold">This page doesn&apos;t exist</h1>
      <p className="text-sm text-gray-600">
        If you were opening a board, check its name. It can only have lowercase
        letters, numbers and dashes.
      </p>
      <Link href="/" className="text-sm font-medium text-accent underline">
        Open the default board
      </Link>
    </main>
  );
}
