import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import nightTopics from "@/content/events/nighttalk";
import { NPCS } from "@/content/npcs";
import { NPC_ART } from "@/content/scenes";
import { fill } from "@/game/engine";
import { brief } from "@/game/summary";
import type { NightTopic, RunState } from "@/game/types";
import { api } from "@/lib/rpc";
import { useGame } from "@/store/game";
import { useMeta } from "@/store/meta";
import { Button, Sticker, TypeText, useHotkeys } from "@/ui/primitives";

import { TypingDots } from "./PingCard";

import "./narrative.css";

// Chat route allows 12 seconds upstream, plus 3 seconds for transport and gateway overhead.
const CHAT_TIMEOUT_MS = 15_000;

// Wire shapes from server/routes/ai.ts; shared.ts only exports Brief.
type ChatHistory = { role: "user" | "npc"; text: string }[];
interface Verdict {
  affinity: number;
  stress: number;
  line: string;
}

function NightConversation({ run, topic }: { run: RunState; topic: NightTopic }) {
  const dispatch = useGame((state) => state.dispatch);
  const enabled = useMeta((state) => state.settings.ai);
  const clientId = useMeta((state) => state.clientId);
  const reduced = useReducedMotion();
  const npc = run.nightTalk!.npc;
  const opener = fill(topic.opener, run);
  const allowed = enabled && run.sem > 0;
  const [mode, setMode] = useState<"ai" | "fallback">(allowed ? "ai" : "fallback");
  const [history, setHistory] = useState<ChatHistory>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [rounds, setRounds] = useState(0);
  const inFlight = useRef(false);
  const completed = useRef(false);
  const mounted = useRef(true);
  const activeController = useRef<AbortController | null>(null);
  const activeTimer = useRef<number | null>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const fallback = mode === "fallback" || !allowed;
  const waiting = busy && !fallback && !verdict;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (activeTimer.current !== null) window.clearTimeout(activeTimer.current);
      activeController.current?.abort();
      activeTimer.current = null;
      activeController.current = null;
    };
  }, []);
  useEffect(() => {
    if (!allowed) setMode("fallback");
  }, [allowed]);
  useEffect(() => {
    const element = transcript.current;
    if (element)
      element.scrollTo({ top: element.scrollHeight, behavior: reduced ? "instant" : "smooth" });
  }, [history, busy, verdict, reduced]);

  const selectFallback = (index: number) => {
    const option = topic.options[index];
    if (!fallback || !option || completed.current) return;
    completed.current = true;
    setHistory((current) => [
      ...current,
      { role: "user", text: fill(option.label, run) },
      { role: "npc", text: fill(option.reply, run) },
    ]);
    setVerdict({ affinity: option.affinity, stress: option.stress, line: fill(option.line, run) });
  };
  useHotkeys(
    Object.fromEntries(
      topic.options.map((_, index) => [String(index + 1), () => selectFallback(index)]),
    ),
    fallback && !verdict,
  );

  const send = async () => {
    const text = message.trim();
    if (
      !text ||
      text.length > 60 ||
      fallback ||
      inFlight.current ||
      completed.current ||
      rounds >= 3
    )
      return;
    inFlight.current = true;
    setBusy(true);
    setMessage("");
    const next: ChatHistory = [...history, { role: "user", text }];
    setHistory(next);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);
    activeController.current = controller;
    activeTimer.current = timer;
    try {
      const result = await api.client.ai.chat(
        {
          clientId,
          runId: run.runId,
          npcId: npc,
          brief: brief(run),
          history: [{ role: "npc", text: opener.slice(0, 80) }, ...history],
          message: text,
          last: rounds === 2,
        },
        { signal: controller.signal },
      );
      if (!mounted.current || completed.current) return;
      if (!useMeta.getState().settings.ai || !result.ok || (rounds === 2 && !result.verdict)) {
        setMode("fallback");
        return;
      }
      setHistory([...next, { role: "npc", text: result.reply }]);
      setRounds((count) => count + 1);
      if (rounds === 2 && result.verdict) {
        completed.current = true;
        setVerdict(result.verdict);
      }
    } catch {
      if (mounted.current && !completed.current) setMode("fallback");
    } finally {
      window.clearTimeout(timer);
      if (activeController.current === controller) {
        activeController.current = null;
        activeTimer.current = null;
      }
      inFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  };

  return (
    <motion.article
      className="narrative-night narrative-nighttalk"
      aria-labelledby="narrative-night-title"
      initial={{ backgroundColor: "#f6f5f4", color: "#000000" }}
      animate={{ backgroundColor: "#213183", color: "#ffffff" }}
      transition={{ duration: reduced ? 0 : 0.8 }}
    >
      <div className="narrative-stars" aria-hidden>
        <Sticker id="star" size={22} />
        <Sticker id="sparkles" size={30} />
        <Sticker id="star" size={14} />
        <Sticker id="crescent-moon" size={42} />
      </div>
      <header className="narrative-night-header">
        <img className="narrative-avatar" src={NPC_ART[npc]} alt="" />
        <h2 id="narrative-night-title">{NPCS[npc].name}</h2>
      </header>
      <div
        className="narrative-messages narrative-night-messages"
        ref={transcript}
        role="log"
        aria-label="夜谈"
        aria-live="polite"
        aria-busy={waiting}
      >
        <p className="narrative-bubble">{opener}</p>
        {history.map((line, index) => (
          <motion.div
            key={index}
            className={`narrative-bubble${line.role === "user" ? " narrative-bubble-self" : ""}`}
            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            {line.role === "npc" ? <TypeText text={line.text} /> : line.text}
          </motion.div>
        ))}
        {waiting && (
          <div className="narrative-bubble narrative-bubble-typing">
            <TypingDots />
          </div>
        )}
      </div>
      {verdict ? (
        <div className="narrative-night-close">
          <Button
            variant="primary"
            data-primary
            onClick={() => dispatch({ t: "nightTalkResult", npc, ...verdict })}
          >
            晚安
          </Button>
        </div>
      ) : fallback ? (
        <div className="narrative-night-options">
          {topic.options.map((option, index) => (
            <Button
              key={option.label}
              className="narrative-choice"
              onClick={() => selectFallback(index)}
            >
              {fill(option.label, run)}
            </Button>
          ))}
        </div>
      ) : (
        <form
          className="narrative-compose"
          onSubmit={(event) => {
            event.preventDefault();
            void send();
          }}
        >
          <label className="sr-only" htmlFor="night-message">
            想说的话
          </label>
          <input
            id="night-message"
            autoComplete="off"
            maxLength={60}
            value={message}
            disabled={waiting}
            placeholder="想说什么？"
            onChange={(event) => setMessage(event.target.value)}
          />
          <Button
            type="submit"
            variant="primary"
            data-primary
            disabled={waiting || !message.trim()}
          >
            发送
          </Button>
        </form>
      )}
    </motion.article>
  );
}

export function NightTalk() {
  const run = useGame((state) => state.run);
  if (!run?.nightTalk || run.phase !== "nighttalk") return null;
  const topic = nightTopics.find((entry) => entry.id === run.nightTalk!.topic);
  if (!topic) return null;
  return (
    <NightConversation
      key={`${run.runId}:${run.sem}:${run.turn}:${run.nightTalk.npc}:${topic.id}`}
      run={run}
      topic={topic}
    />
  );
}
