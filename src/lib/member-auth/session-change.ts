import { getGlobalBroadcastChannel } from "better-auth/client";

/** An invalidation hint only. Identity always comes from a fresh server read. */
export function announceMemberSessionChange() {
  if (typeof window === "undefined") return;
  getGlobalBroadcastChannel().post({
    event: "session",
    data: { trigger: "getSession" },
    clientId: globalThis.crypto.randomUUID(),
  });
}

export function watchMemberSessionChange(invalidate: () => void) {
  const channel = getGlobalBroadcastChannel();
  const unsubscribe = channel.subscribe(invalidate);
  const stop = channel.setup();
  return () => { unsubscribe(); stop(); };
}
