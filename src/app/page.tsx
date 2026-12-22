import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SetupNotice } from "@/components/ui/setup-notice";
import { CommentsBoard } from "@/features/comments";
import { getLiveblocksSecretKey } from "@/lib/env";
import { parseRoomId } from "@/lib/rooms";

const IMAGE = {
  src: "/portfolio.svg",
  alt: "Ring chart of a sample fund's portfolio, split into eight sectors",
  width: 800,
  height: 1000,
};

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <main className="h-dvh">
      <Suspense fallback={<Loading />}>
        <Board searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Board({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const roomId = parseRoomId((await searchParams).room);
  if (!roomId) notFound();
  if (!getLiveblocksSecretKey()) return <SetupNotice />;

  return <CommentsBoard key={roomId} roomId={roomId} image={IMAGE} />;
}

function Loading() {
  return (
    <p
      role="status"
      className="flex h-full items-center justify-center text-sm text-gray-500"
    >
      Loading…
    </p>
  );
}
