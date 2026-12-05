"use client";

import { useState } from "react";

/**
 * Share or save a card image, with a link that goes along with it.
 * The link is also put on the clipboard, because some apps keep only the image.
 */
export function useCardShare(file: File | null, title: string, path: string) {
  const [note, setNote] = useState("");
  const link = () => `${window.location.origin}${path}`;

  function copy(url: string) {
    const failed = () => setNote(`Copy this link: ${url}`);
    if (!navigator.clipboard) return failed();
    navigator.clipboard.writeText(url).then(() => setNote("Link copied. Paste it with your card."), failed);
  }

  function download() {
    if (!file) return;
    const href = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = href;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  function save() {
    copy(link());
    download();
  }

  async function share() {
    if (!file) return;
    const url = link();
    copy(url); // not awaited: share() must run directly from the tap
    const data = { files: [file], title, text: url };
    if (!navigator.canShare?.(data)) return download();
    try {
      await navigator.share(data);
    } catch (e) {
      if ((e as Error).name !== "AbortError") download();
    }
  }

  return { share, save, note };
}
