export function SetupNotice() {
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="max-w-md rounded-xl bg-white p-6 shadow-lg">
        <h1 className="mb-2 font-semibold">One step left: add your key</h1>
        <p className="text-sm text-gray-600">
          Copy <code>.env.example</code> to <code>.env.local</code>, set{" "}
          <code>LIVEBLOCKS_SECRET_KEY</code> to your Liveblocks secret key (it
          starts with <code>sk_</code>), then restart the app.
        </p>
      </div>
    </div>
  );
}
