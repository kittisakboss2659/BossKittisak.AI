"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { goBack } from "@/components/navigation/go-back";

/** App-wide keyboard shortcuts. ESC-to-close for any individual dialog is
 * handled locally by components/navigation/modal.tsx (it only needs to act
 * while that particular dialog is open); this component covers the two
 * global shortcuts that apply everywhere. */
export function GlobalKeyboardShortcuts() {
  const router = useRouter();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.altKey && event.key === "ArrowLeft") {
        event.preventDefault();
        goBack(router);
        return;
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        const searchInput = document.querySelector<HTMLInputElement>("[data-search-input]");
        if (searchInput) {
          event.preventDefault();
          searchInput.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  return null;
}
