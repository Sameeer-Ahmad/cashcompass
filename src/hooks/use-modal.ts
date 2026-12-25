import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";

// Closes the dialog around an element, with its animation.
export function closeDialog(element: Element | null) {
  element?.closest("dialog")?.close();
}

// Opens the dialog when it appears. Closing it gives the focus back.
export function useModal(onClose: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const handleClosed = useEffectEvent(onClose);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;

    // Both the press and the release count, so selecting text past the edge
    // doesn't close it.
    let startedOutside = false;

    function isOutside({ target, clientX, clientY }: MouseEvent) {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      return (
        target === dialog &&
        (clientX < left || clientX > right || clientY < top || clientY > bottom)
      );
    }

    function handlePointerDown(event: PointerEvent) {
      // With a calendar open, a press outside only closes the calendar.
      startedOutside =
        isOutside(event) && !dialog.querySelector(":popover-open");
    }

    function handleClick(event: MouseEvent) {
      if (startedOutside && isOutside(event)) dialog.close();
      startedOutside = false;
    }

    function finishClosing() {
      removeEventListener("pointerdown", finishClosing, true);
      removeEventListener("keydown", finishClosing, true);
      if (dialog.isConnected && !dialog.open) flushSync(handleClosed);
    }

    // It stays on the page until its closing animation is over. The next press
    // ends that early, because it may open another dialog.
    async function handleClose() {
      addEventListener("pointerdown", finishClosing, true);
      addEventListener("keydown", finishClosing, true);
      const animations = dialog.getAnimations();
      await Promise.allSettled(animations.map(({ finished }) => finished));
      finishClosing();
    }

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("click", handleClick);
    dialog.addEventListener("close", handleClose);
    dialog.showModal();
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("click", handleClick);
      dialog.removeEventListener("close", handleClose);
      dialog.close();
    };
  }, []);

  return dialogRef;
}
