import { ENDINGS } from "@/content/endings";
import type { EndingId } from "@/game/types";
import { Sticker } from "@/ui/primitives/Sticker";

export type Distribution = Record<string, number>;
const colors = ["#62aef0", "#ff64c8", "#2a9d99", "#dd5b00", "#1aae39", "#a39e98"];
export function DailyBar({ counts }: { counts: Distribution | null }) {
  const total = counts?._total ?? 0;
  const rows = Object.entries(counts ?? {})
    .filter(([id, value]) => id !== "_total" && value > 0 && Object.hasOwn(ENDINGS, id))
    .sort((a, b) => b[1] - a[1]);
  return (
    <section className="w-full text-left">
      <h2 className="mb-5 text-xl font-semibold">今天 {total} 位新生的去向</h2>
      <div
        className="bg-hairline mb-5 flex h-5 overflow-hidden rounded-full"
        role="img"
        aria-label={
          rows.map(([id, count]) => ENDINGS[id as EndingId].name + " " + count + "人").join("，") ||
          "暂无记录"
        }
      >
        {rows.map(([id, count], i) => (
          <div
            key={id}
            style={{
              width: total ? (count / total) * 100 + "%" : 0,
              backgroundColor: colors[i % colors.length],
            }}
          />
        ))}
      </div>
      <div className="grid gap-3">
        {rows.map(([id, count], i) => (
          <div key={id} className="flex items-center gap-3">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: colors[i % colors.length] }}
            />
            <Sticker id={ENDINGS[id as EndingId].sticker} size={28} />
            <span className="flex-1 text-sm">{ENDINGS[id as EndingId].name}</span>
            <span className="text-sm tabular-nums">{count}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
