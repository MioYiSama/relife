import type { SVGProps } from "react";

import sprite from "@/assets/stickers.svg?url";
import type { StickerId } from "@/game/types";

export interface StickerProps extends Omit<SVGProps<SVGSVGElement>, "id"> {
  id: StickerId;
  size?: number | string;
  label?: string;
}

export function Sticker({ id, size = 32, label, style, ...props }: StickerProps) {
  return (
    <svg
      {...props}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      style={{
        flexShrink: 0,
        overflow: "visible",
        filter:
          "drop-shadow(0 0 0.75px #fff) drop-shadow(0 0 0.75px #fff) drop-shadow(0 0 0.75px #fff) drop-shadow(0 0 0.75px #fff) drop-shadow(0 2px 3px rgb(0 0 0 / 0.12))",
        ...style,
      }}
    >
      <use href={`${sprite}#${id}`} />
    </svg>
  );
}
