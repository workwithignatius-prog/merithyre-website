"use client";

import { useEffect } from "react";

/**
 * Starts the visual editor when the page is opened with ?mh-edit inside the WordPress
 * "Edit website" screen. Visitors never download the editor itself.
 */
export function EditBridge() {
  useEffect(() => {
    if (window.parent === window || !new URLSearchParams(window.location.search).has("mh-edit")) return;
    void import("./edit-runtime").then((m) => m.start());
  }, []);
  return null;
}
