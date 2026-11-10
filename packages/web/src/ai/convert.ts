import type { ChoiceDef, Effect, EventDef, NpcId, SceneId } from "@/game/types";

export interface SemesterScene {
  title: string;
  scene: SceneId;
  speaker: NpcId | null;
  text: string[];
  choices: {
    label: string;
    check?: ChoiceDef["check"];
    ok: { text: string; effects: Effect[] };
    fail?: { text: string; effects: Effect[] };
  }[];
}
export interface SemesterPing {
  speaker: NpcId;
  lines: string[];
  replies: { label: string; effects: Effect[] }[];
}

/** Server prose is already validated; adapt only the engine's structural fields. */
export function sceneToEvent(scene: SemesterScene, sem: number): EventDef {
  return {
    id: `ai_${sem}_scene`,
    kind: "scene",
    pool: "daily",
    ai: true,
    once: true,
    title: scene.title,
    scene: scene.scene,
    ...(scene.speaker ? { speaker: scene.speaker } : {}),
    ...(scene.scene === "rooftop" ? { night: true } : {}),
    text: scene.text,
    choices: scene.choices.map((choice) => ({
      label: choice.label,
      ...(choice.check ? { check: choice.check } : {}),
      ok: { text: [choice.ok.text], effects: choice.ok.effects },
      ...(choice.fail ? { fail: { text: [choice.fail.text], effects: choice.fail.effects } } : {}),
    })),
  };
}

export function pingToEvent(ping: SemesterPing, sem: number): EventDef {
  return {
    id: `ai_${sem}_ping`,
    kind: "ping",
    pool: "ping",
    ai: true,
    once: true,
    title: "新消息",
    scene: "phone",
    speaker: ping.speaker,
    text: ping.lines,
    choices: ping.replies.map((reply) => ({
      label: reply.label,
      ok: { text: [reply.label], effects: reply.effects },
    })),
  };
}
