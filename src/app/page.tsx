import { notFound } from "next/navigation";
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

export default async function Page({ searchParams }: PageProps<"/">) {
  const roomId = parseRoomId((await searchParams).room);
  if (!roomId) notFound();

  return (
    <main className="h-dvh">
      {getLiveblocksSecretKey() ? (
        <CommentsBoard key={roomId} roomId={roomId} image={IMAGE} />
      ) : (
        <SetupNotice />
      )}
    </main>
  );
}
