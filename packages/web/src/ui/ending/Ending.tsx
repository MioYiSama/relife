import { useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import type { RunState } from "@/game/types";
import { shanghaiDate } from "@/lib/date";
import { api } from "@/lib/rpc";
import { savePoster } from "@/lib/share";
import { useGame } from "@/store/game";
import { useMeta } from "@/store/meta";
import { Button, Sticker } from "@/ui/primitives";

import type { Distribution } from "./DailyBar";
import { DeskComposer } from "./DeskComposer";
import { Dossier } from "./Dossier";
import { LegacyPick } from "./LegacyPick";
import { Poster } from "./Poster";

const submissions = new Map<string, Promise<{ all: Distribution; daily: Distribution | null }>>();
function record(run: RunState) {
  let request = submissions.get(run.runId);
  if (request) return request;
  const meta = useMeta.getState();
  const date = run.seed.slice(6);
  const firstDaily = run.daily && date === shanghaiDate() && !meta.dailyDone[date];
  const recorded = meta.recordedRunIds.includes(run.runId);
  meta.recordRun(run.dossier!, run);
  request = recorded
    ? Promise.all([
        api.client.stats.get({ scope: "all" }),
        run.daily ? api.client.stats.get({ scope: "daily" }) : Promise.resolve(null),
      ]).then(([all, daily]) => ({ all, daily }))
    : api.client.stats
        .submit({
          runId: run.runId,
          clientId: meta.clientId,
          endingId: run.dossier!.endingId,
          daily: firstDaily,
        })
        .then(async (result) => ({
          all: result.all,
          daily:
            result.daily ?? (run.daily ? await api.client.stats.get({ scope: "daily" }) : null),
        }));
  submissions.set(run.runId, request);
  return request;
}

export function Ending() {
  const run = useGame((s) => s.run);
  if (!run?.dossier) return null;
  return <EndingPage key={run.runId} run={run} />;
}
function EndingPage({ run }: { run: RunState }) {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const poster = useRef<HTMLDivElement>(null);
  const [counts, setCounts] = useState<{ all: Distribution | null; daily: Distribution | null }>({
    all: null,
    daily: null,
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    void record(run)
      .then((result) => {
        if (active) setCounts(result);
      })
      .catch(() => {
        /* Offline runs still keep the full dossier. */
      });
    return () => {
      active = false;
    };
  }, [run]);
  const save = async () => {
    if (!poster.current || saving) return;
    setSaving(true);
    setNotice("");
    try {
      await savePoster(poster.current, "Re-LIFE-" + run.seed + ".png");
    } catch {
      setNotice("图片没保存成功，再试一次。");
    } finally {
      setSaving(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        window.location.origin + "/?seed=" + encodeURIComponent(run.seed),
      );
      setNotice("同款链接已复制");
    } catch {
      setNotice(
        "复制失败，请复制地址：" +
          window.location.origin +
          "/?seed=" +
          encodeURIComponent(run.seed),
      );
    }
  };
  return (
    <main className="bg-paper relative min-h-svh overflow-hidden px-4 py-8 sm:px-6 sm:py-16">
      {run.dossier!.rarity === "ssr" && !reduced && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-screen overflow-hidden"
        >
          {Array.from({ length: 18 }, (_, i) => (
            <motion.div
              key={i}
              style={{ position: "absolute", left: ((i * 37) % 100) + "%" }}
              initial={{ y: -80, rotate: 0 }}
              animate={{ y: 1100, rotate: i % 2 ? 240 : -240 }}
              transition={{ duration: 3.8 + (i % 3), delay: i * 0.06 }}
            >
              <Sticker id="graduation-cap" size={26 + (i % 4) * 8} />
            </motion.div>
          ))}
        </div>
      )}
      <div className="relative mx-auto max-w-2xl space-y-6">
        <Dossier run={run} dossier={run.dossier!} all={counts.all} daily={counts.daily} />
        <DeskComposer run={run} />
        <LegacyPick run={run} />
        <div className="grid grid-cols-2 gap-3">
          <Button disabled={saving} className="px-2" onClick={() => void save()}>
            {saving ? "正在保存…" : "保存图片"}
          </Button>
          <Button className="px-2" onClick={() => void copy()}>
            复制同款链接
          </Button>
        </div>
        {notice && (
          <p role="status" className="text-ink-3 text-center text-sm break-words">
            {notice}
          </p>
        )}
        <Button
          variant="primary"
          className="w-full"
          onClick={() => {
            useGame.getState().abandon();
            void navigate({ to: "/" });
          }}
        >
          再读一次
        </Button>
        <Button
          className="w-full border-transparent bg-transparent"
          nativeButton={false}
          render={<a href="/archive" />}
        >
          档案室
        </Button>
      </div>
      <Poster run={run} nodeRef={poster} />
    </main>
  );
}
