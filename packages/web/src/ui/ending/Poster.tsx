import type { Ref } from "react";

import { ENDINGS } from "@/content/endings";
import { MAJORS } from "@/content/majors";
import { NPCS } from "@/content/npcs";
import { REGRETS } from "@/content/regrets";
import { TITLES } from "@/content/titles";
import { fill, templateBiography } from "@/game/summary";
import type { RunState } from "@/game/types";
import { Sticker } from "@/ui/primitives";

export function Poster({ run, nodeRef }: { run: RunState; nodeRef: Ref<HTMLDivElement> }) {
  const dossier = run.dossier!;
  const ending = ENDINGS[dossier.endingId];
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed top-0 left-[-10000px]"
      style={{ width: 540, height: 720 }}
    >
      <div
        ref={nodeRef}
        style={{
          width: 540,
          height: 720,
          padding: 28,
          background: "#f6f5f4",
          color: "#000",
          fontFamily: '"Inter Variable", "PingFang SC", sans-serif',
        }}
      >
        <div
          style={{
            height: "100%",
            border:
              "2px solid " +
              { n: "#e6e6e6", r: "#62aef0", sr: "#dd5b00", ssr: "#ff64c8" }[dossier.rarity],
            borderRadius: 12,
            padding: "24px 28px",
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12,
              color: "#615d59",
            }}
          >
            <span>Re:LIFE · 鹿鸣大学</span>
            <span>毕业档案 / {dossier.rarity.toUpperCase()}</span>
          </div>
          <div style={{ textAlign: "center" }}>
            <Sticker id={ending.sticker} size={88} className="mx-auto" />
            <h1 style={{ margin: "12px 0 6px", fontSize: 32, fontWeight: 700, lineHeight: 1.2 }}>
              {ending.name}
            </h1>
            <p style={{ fontSize: 13, color: "#615d59" }}>{ending.subtitle}</p>
            <p style={{ marginTop: 16, fontSize: 17, fontWeight: 600 }}>
              {dossier.name} / {MAJORS[dossier.majorId].name}
            </p>
          </div>
          <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 7 }}>
            {dossier.titles.map((id) => (
              <span
                key={id}
                style={{
                  border: "1px solid #e6e6e6",
                  borderRadius: 20,
                  padding: "5px 10px",
                  fontSize: 11,
                }}
              >
                {TITLES[id].name}
              </span>
            ))}
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-around",
              padding: "14px 0",
              borderBlock: "1px solid #e6e6e6",
              textAlign: "center",
            }}
          >
            {[
              ["GPA", dossier.stats.gpa.toFixed(2)],
              ["翘课", dossier.stats.skips],
              ["熬夜", dossier.stats.allnighters],
              ["连招", dossier.stats.combos],
            ].map(([label, value]) => (
              <div key={label}>
                <strong style={{ fontSize: 23 }}>{value}</strong>
                <div style={{ fontSize: 10, color: "#615d59" }}>{label}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.9 }}>
            {dossier.npcLines.slice(0, 2).map(({ npc, tier }) => (
              <p key={npc}>
                {NPCS[npc].name}：{fill(NPCS[npc].endLines[tier], run)}
              </p>
            ))}
          </div>
          <div style={{ display: "grid", gap: 7 }}>
            {dossier.regrets.map(({ id, done }) => (
              <div
                key={id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 12,
                }}
              >
                <span>{REGRETS[id].text}</span>
                <span style={{ color: "#2a9d99", fontWeight: 700 }}>{done ? "释怀" : ""}</span>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 12, lineHeight: 1.8, color: "#615d59", margin: 0 }}>
            {templateBiography(run).split("。")[0]}。
          </p>
          <footer
            style={{
              marginTop: "auto",
              paddingTop: 12,
              borderTop: "1px solid #e6e6e6",
              fontSize: 9,
              color: "#615d59",
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <span>relife-u2yslisyvol.qoder.zone</span>
            <span style={{ overflowWrap: "anywhere" }}>seed: {run.seed}</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
