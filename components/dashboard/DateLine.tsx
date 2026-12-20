"use client";

import { useSyncExternalStore } from "react";

// Empty on the server, real date in the browser (avoids prerender/hydration issues)
const subscribe = () => () => {};
const getClient = () =>
  new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });
const getServer = () => "";

export default function DateLine() {
  const today = useSyncExternalStore(subscribe, getClient, getServer);
  // return <p className="date">{today || "\u00A0"} dskjabskdjbajskbdjkasb</p>;
  return <p className="date "> {today || "\u00A0"}</p>;
}
