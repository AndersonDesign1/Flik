"use client";

import { useCallback, useRef, useState } from "react";

/** Counts uploads still running, so a form can't be saved without them. */
export function usePendingUploads() {
  const pending = useRef(0);
  const [isUploading, setIsUploading] = useState(false);

  const trackUpload = useCallback(async (upload: Promise<void>) => {
    pending.current += 1;
    setIsUploading(true);
    try {
      await upload;
    } finally {
      pending.current -= 1;
      setIsUploading(pending.current > 0);
    }
  }, []);

  /** Right now, not as of the last render. */
  const hasPendingUploads = useCallback(() => pending.current > 0, []);

  return { hasPendingUploads, isUploading, trackUpload };
}
