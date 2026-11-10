import { createFileRoute, Navigate } from "@tanstack/react-router";
import { LayoutGroup } from "motion/react";
import { useEffect } from "react";

import { mountAiDirector } from "@/ai/director";
import { playUntil } from "@/game/bot";
import { api } from "@/lib/rpc";
import { useGame } from "@/store/game";
import { writeRun } from "@/store/persist";
import { Ending } from "@/ui/ending/Ending";
import { Wrapped } from "@/ui/ending/Wrapped";
import { Dorm } from "@/ui/intake/Dorm";
import { Letter } from "@/ui/intake/Letter";
import { Talents } from "@/ui/intake/Talents";
import { Button, useHotkeys } from "@/ui/primitives";
import { Shell } from "@/ui/shell/Shell";
import { Board } from "@/ui/stage/Board";
import { Break } from "@/ui/stage/Break";
import { EventCard } from "@/ui/stage/EventCard";
import { Finals } from "@/ui/stage/Finals";
import { NightTalk } from "@/ui/stage/NightTalk";
import { PingCard } from "@/ui/stage/PingCard";
import { Resolve } from "@/ui/stage/Resolve";
import { SemIntro } from "@/ui/stage/SemIntro";

export const Route = createFileRoute("/play")({ component: Play });
const deskRequested = new Set<string>();

function Play() {
  const run = useGame((state) => state.run);
  useEffect(mountAiDirector, []);
  useEffect(() => {
    if (!run || run.phase !== "letter" || deskRequested.has(run.runId)) return;
    deskRequested.add(run.runId);
    const runId = run.runId;
    void api.client.desk
      .sample({})
      .then((items) => {
        if (useGame.getState().run?.runId === runId)
          useGame.getState().dispatch({ t: "deskLoaded", items });
      })
      .catch(() => {});
  }, [run?.runId, run?.phase]);
  useHotkeys({
    Enter: () => {
      const primary = document.querySelector<HTMLButtonElement>(
        "[data-primary]:not([disabled]):not([data-disabled])",
      );
      primary?.click();
    },
  });
  if (!run) return <Navigate to="/" />;
  if (run.phase === "letter") return <Letter />;
  if (run.phase === "talents") return <Talents />;
  if (run.phase === "dorm") return <Dorm />;
  if (run.phase === "wrapped") return <Wrapped />;
  if (run.phase === "ending") return <Ending />;
  const screen = (() => {
    switch (run.phase) {
      case "semIntro":
        return <SemIntro key={run.sem} />;
      case "plan":
        return <Board />;
      case "resolve":
        return <Resolve key={`${run.sem}-${run.turn}`} />;
      case "event":
      case "outcome":
        return <EventCard key={run.event?.def.id} />;
      case "ping":
        return <PingCard key={run.event?.def.id} />;
      case "nighttalk":
        return <NightTalk key={`${run.sem}-${run.turn}`} />;
      case "finals":
      case "finalsResult":
        return <Finals key={run.sem} />;
      case "break":
      case "breakResult":
        return <Break key={run.sem} />;
    }
  })();
  return (
    <LayoutGroup id={run.runId}>
      <Shell>
        {import.meta.env.DEV && (
          <div className="mb-3 flex justify-end">
            <Button
              className="text-ink-3 min-h-11 px-3 text-xs"
              onClick={() => {
                const current = useGame.getState().run;
                if (!current) return;
                const next = playUntil(current, "random", "wrapped");
                useGame.setState({ run: next });
                writeRun(next);
              }}
            >
              自动毕业
            </Button>
          </div>
        )}
        {screen}
      </Shell>
    </LayoutGroup>
  );
}
