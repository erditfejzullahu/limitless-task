"use client";

import { useRoom, useSelf } from "@liveblocks/react";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { USERS } from "@/lib/users";

const MENU_ID = "user-menu";

/**
 * Shows who you are and lets you become another demo user.
 *
 * It's a plain form, so switching reloads the page. The browser then asks
 * about unsent text first, and nothing has changed yet if you decide to stay.
 */
export function UserSwitcher() {
  const room = useRoom();
  const self = useSelf((me) => ({ id: me.id, name: me.info.name }));
  if (!self) return null;

  return (
    <>
      <Button variant="label" popoverTarget={MENU_ID}>
        <span>
          You are <strong className="font-medium">{self.name}</strong>
        </span>
        <ChevronDown className="size-4" aria-hidden />
      </Button>
      <div
        id={MENU_ID}
        popover="auto"
        className="fixed inset-auto top-16 left-4 w-56 rounded-xl bg-white p-1.5 shadow-lg"
      >
        <form
          method="post"
          action="/api/demo-user"
          aria-label="Switch user"
          className="flex flex-col"
        >
          <input type="hidden" name="roomId" value={room.id} />
          {USERS.map(({ id, name }) => (
            <Button
              key={id}
              type="submit"
              variant="menuItem"
              name="userId"
              value={id}
              aria-current={id === self.id || undefined}
            >
              <span className="flex-1 text-left">{name}</span>
              {id === self.id && <Check className="size-4" aria-hidden />}
            </Button>
          ))}
        </form>
      </div>
    </>
  );
}
