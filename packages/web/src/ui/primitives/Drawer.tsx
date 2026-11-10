import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import type { ReactElement, ReactNode } from "react";

import { sfx } from "@/lib/sfx";

export interface DrawerProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: ReactNode;
  trigger?: ReactElement;
  children: ReactNode;
  className?: string;
}

export function Drawer({
  open,
  onOpenChange,
  title,
  trigger,
  children,
  className = "",
}: DrawerProps) {
  return (
    <BaseDrawer.Root open={open} onOpenChange={onOpenChange} swipeDirection="down">
      {trigger && <BaseDrawer.Trigger render={trigger} />}
      <BaseDrawer.Portal>
        <BaseDrawer.Backdrop className="fixed inset-0 z-50 bg-black/20 transition-opacity duration-250 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <BaseDrawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
          <BaseDrawer.Popup
            className={`border-hairline bg-canvas shadow-elevated max-h-[90dvh] w-full max-w-xl [transform:translateY(var(--drawer-swipe-movement-y))] overflow-y-auto overscroll-contain rounded-t-xl border px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] transition-transform duration-300 outline-none data-ending-style:translate-y-full data-starting-style:translate-y-full data-swiping:transition-none motion-reduce:transition-none ${className}`}
          >
            <div aria-hidden className="bg-hairline mx-auto mb-3 h-1 w-10 rounded-full" />
            <div className="mb-4 flex items-center justify-between gap-4">
              <BaseDrawer.Title className="text-[22px] font-bold tracking-[-0.01em]">
                {title}
              </BaseDrawer.Title>
              <BaseDrawer.Close
                aria-label="关闭"
                onClick={() => sfx("tap")}
                className="text-ink-3 hover:bg-paper focus-visible:outline-primary flex size-11 cursor-pointer items-center justify-center rounded-md text-2xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                ×
              </BaseDrawer.Close>
            </div>
            <BaseDrawer.Content>{children}</BaseDrawer.Content>
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
}

export { BaseDrawer as DrawerParts };
