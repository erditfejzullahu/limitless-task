declare global {
  interface Liveblocks {
    UserMeta: {
      id: string;
      info: { name: string };
    };
    /** Position on the image: 0 is the left/top edge, 1 the right/bottom. */
    ThreadMetadata: {
      x: number;
      y: number;
    };
  }
}

export {};
