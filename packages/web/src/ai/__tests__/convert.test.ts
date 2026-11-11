import { describe, expect, test } from "vite-plus/test";

import { EVENTS, validateContent } from "@/content";
import type { EventDef } from "@/game/types";

import { pingToEvent, sceneToEvent, type SemesterPing, type SemesterScene } from "../convert";

function localErrors(event: EventDef): string[] {
  return validateContent([...EVENTS, event]).filter(
    (error) => error.startsWith(`${event.id}:`) || error.startsWith(`${event.id}.`),
  );
}

describe("AI event adapters", () => {
  test("adapts an ordinary scene without inventing optional fields", () => {
    const scene: SemesterScene = {
      title: "Quiet study",
      scene: "library",
      speaker: null,
      text: ["A seat opens by the window.", "Your notes are ready."],
      choices: [
        { label: "Read", ok: { text: "One page done.", effects: [{ attr: "xueshi", add: 1 }] } },
        { label: "Rest", ok: { text: "Take a breath.", effects: [{ stress: -1 }] } },
      ],
    };
    const converted = sceneToEvent(scene, 2);
    expect(converted).toMatchObject({
      id: "ai_2_scene",
      kind: "scene",
      pool: "daily",
      ai: true,
      once: true,
      title: scene.title,
      scene: "library",
      text: scene.text,
    });
    expect(converted).not.toHaveProperty("speaker");
    expect(converted).not.toHaveProperty("night");
    expect(converted.choices).toEqual([
      { label: "Read", ok: { text: ["One page done."], effects: [{ attr: "xueshi", add: 1 }] } },
      { label: "Rest", ok: { text: ["Take a breath."], effects: [{ stress: -1 }] } },
    ]);
    for (const choice of converted.choices) {
      expect(choice).not.toHaveProperty("check");
      expect(choice).not.toHaveProperty("fail");
    }
    expect(localErrors(converted)).toEqual([]);
  });

  test("preserves rooftop speaker, check and both outcomes", () => {
    const scene: SemesterScene = {
      title: "Night air",
      scene: "rooftop",
      speaker: "xiaoman",
      text: ["The roof is quiet."],
      choices: [
        {
          label: "Share notes",
          check: { attr: "renyuan", dc: 20 },
          ok: { text: "A good chat.", effects: [{ npc: "xiaoman", add: 1 }] },
          fail: { text: "Try next time.", effects: [{ stress: 1 }] },
        },
        { label: "Head back", ok: { text: "Time to rest.", effects: [{ stress: -1 }] } },
      ],
    };
    const converted = sceneToEvent(scene, 7);
    expect(converted).toMatchObject({
      id: "ai_7_scene",
      kind: "scene",
      pool: "daily",
      ai: true,
      once: true,
      title: scene.title,
      scene: "rooftop",
      speaker: "xiaoman",
      night: true,
      text: scene.text,
    });
    expect(converted.choices).toEqual([
      {
        label: "Share notes",
        check: { attr: "renyuan", dc: 20 },
        ok: { text: ["A good chat."], effects: [{ npc: "xiaoman", add: 1 }] },
        fail: { text: ["Try next time."], effects: [{ stress: 1 }] },
      },
      { label: "Head back", ok: { text: ["Time to rest."], effects: [{ stress: -1 }] } },
    ]);
    expect(localErrors(converted)).toEqual([]);
  });

  test("adapts every ping reply into an outcome with preserved effects", () => {
    const ping: SemesterPing = {
      speaker: "ziheng",
      lines: ["Lunch?", "Meet at noon."],
      replies: [
        { label: "See you", effects: [{ npc: "ziheng", add: 1 }] },
        { label: "Not today", effects: [{ stress: -1 }] },
        { label: "After class", effects: [{ attr: "renyuan", add: 1 }] },
      ],
    };
    const converted = pingToEvent(ping, 4);
    expect(converted).toMatchObject({
      id: "ai_4_ping",
      kind: "ping",
      pool: "ping",
      ai: true,
      once: true,
      scene: "phone",
      speaker: "ziheng",
      text: ping.lines,
    });
    expect(converted).not.toHaveProperty("night");
    expect(converted.choices).toEqual([
      { label: "See you", ok: { text: ["See you"], effects: [{ npc: "ziheng", add: 1 }] } },
      { label: "Not today", ok: { text: ["Not today"], effects: [{ stress: -1 }] } },
      {
        label: "After class",
        ok: { text: ["After class"], effects: [{ attr: "renyuan", add: 1 }] },
      },
    ]);
    for (const choice of converted.choices) {
      expect(choice).not.toHaveProperty("check");
      expect(choice).not.toHaveProperty("fail");
    }
    expect(localErrors(converted)).toEqual([]);
  });
});
