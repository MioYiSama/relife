import { brief, callbackMark } from "@/game/summary";
import { api } from "@/lib/rpc";
import { useGame } from "@/store/game";
import { useMeta } from "@/store/meta";

import { pingToEvent, sceneToEvent } from "./convert";

const requested = new Set<string>();

/** Background requests never hold up the phase machine or consume its random streams. */
export function mountAiDirector() {
  const update = () => {
    const { run, dispatch } = useGame.getState();
    const meta = useMeta.getState();
    if (!run) return;
    if (run.aiEnabled !== meta.settings.ai) {
      dispatch({ t: "setAi", enabled: meta.settings.ai });
      return;
    }
    if (run.phase !== "semIntro" || run.sem < 1 || !meta.settings.ai) return;
    const key = `${run.runId}:${run.sem}`;
    if (requested.has(key) || run.ai[run.sem]?.scene || run.ai[run.sem]?.ping) return;
    requested.add(key);
    const mark = callbackMark(run);
    void api.client.ai
      .semester({
        clientId: meta.clientId,
        runId: run.runId,
        sem: run.sem,
        brief: brief(run, mark ? { line: mark.line } : undefined),
      })
      .then((result) => {
        if (!result.ok || useGame.getState().run?.runId !== run.runId) return;
        useGame.getState().dispatch({
          t: "aiContent",
          sem: run.sem,
          scene: sceneToEvent(result.scene, run.sem),
          ...(mark ? { callbackMarkId: mark.id } : {}),
          ping: pingToEvent(result.ping, run.sem),
        });
      })
      .catch(() => {});
  };
  const game = useGame.subscribe(update);
  const meta = useMeta.subscribe((state, previous) => {
    if (state.settings.ai !== previous.settings.ai) update();
  });
  update();
  return () => {
    game();
    meta();
  };
}
