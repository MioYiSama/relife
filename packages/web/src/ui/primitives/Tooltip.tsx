import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";

export interface TooltipProps {
  content: ReactNode;
  children: ReactElement;
}

/** Focus/hover plus touch long-press; the trigger stays the supplied element. */
export function Tooltip({ content, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  const cancel = () => {
    window.clearTimeout(timer.current);
    timer.current = 0;
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <BaseTooltip.Provider delay={350}>
      <BaseTooltip.Root open={open} onOpenChange={setOpen}>
        <BaseTooltip.Trigger
          render={children}
          onPointerDown={(event) => {
            if (event.pointerType !== "touch") return;
            cancel();
            timer.current = window.setTimeout(() => setOpen(true), 450);
          }}
          onPointerUp={cancel}
          onPointerCancel={cancel}
          onPointerLeave={cancel}
        />
        <BaseTooltip.Portal>
          <BaseTooltip.Positioner sideOffset={8} className="z-70">
            <BaseTooltip.Popup className="border-hairline bg-canvas text-ink-2 shadow-elevated max-w-64 rounded-md border px-3 py-2 text-sm leading-5 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
              {content}
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
      </BaseTooltip.Root>
    </BaseTooltip.Provider>
  );
}
