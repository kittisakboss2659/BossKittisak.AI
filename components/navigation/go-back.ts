/** Shared "go back" behavior: uses browser history when there is somewhere
 * to go back to, otherwise falls back to the Dashboard. Shared between the
 * Back button and the Alt+Left keyboard shortcut so both behave identically. */
export function goBack(router: { back: () => void; push: (href: string) => void }) {
  if (typeof window !== "undefined" && window.history.length > 1) {
    router.back();
  } else {
    router.push("/dashboard");
  }
}
