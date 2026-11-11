import { z } from "zod";

import {
  BIO_LIMITS,
  BRIEF_LIMITS,
  CALLBACK_LINE_MAX,
  NPCS,
  type BioInput,
  type Brief,
} from "../shared.ts";

const npcId = z.enum(Object.keys(NPCS) as [keyof typeof NPCS, ...(keyof typeof NPCS)[]]);
const briefShape = {
  name: z.string().min(1).max(BRIEF_LIMITS.name),
  major: z.string().min(1).max(BRIEF_LIMITS.major),
  sem: z.int().min(0).max(8),
  talents: z.array(z.string().max(BRIEF_LIMITS.talent)).max(BRIEF_LIMITS.talents),
  attrs: z.object({
    xueshi: z.number(),
    renyuan: z.number(),
    tipo: z.number(),
    linggan: z.number(),
    yueli: z.number(),
  }),
  stress: z.number(),
  money: z.number(),
  gpa: z.number(),
  track: z.string().max(BRIEF_LIMITS.track).nullable(),
  clubs: z.array(z.string().max(BRIEF_LIMITS.club)).max(BRIEF_LIMITS.clubs),
  npcs: z
    .array(
      z.object({
        id: npcId,
        name: z.string().max(BRIEF_LIMITS.npcName),
        affinity: z.number(),
      }),
    )
    .max(BRIEF_LIMITS.npcs),
  recent: z.array(z.string().max(BRIEF_LIMITS.recent)).max(BRIEF_LIMITS.recentCount),
  regrets: z.array(z.string().max(BRIEF_LIMITS.regret)).max(BRIEF_LIMITS.regrets),
  callback: z.object({ line: z.string().min(1).max(CALLBACK_LINE_MAX) }).optional(),
};

export const briefSchema = z
  .object(briefShape)
  .refine((brief: Brief) => JSON.stringify(brief).length <= BRIEF_LIMITS.chars);

export const bioSchema = z
  .object({
    ...briefShape,
    ending: z.object({
      name: z.string().max(BIO_LIMITS.endingName),
      subtitle: z.string().max(BIO_LIMITS.endingSubtitle),
    }),
    titles: z.array(z.string().max(BIO_LIMITS.title)).max(BIO_LIMITS.titles),
    npcLines: z.array(z.string().max(BIO_LIMITS.npcLine)).max(BIO_LIMITS.npcLines),
    log: z.array(z.string().max(BIO_LIMITS.logLine)).max(BIO_LIMITS.log),
  })
  .refine(
    ({ ending: _ending, titles: _titles, npcLines: _npcLines, log: _log, ...brief }: BioInput) =>
      JSON.stringify(brief).length <= BRIEF_LIMITS.chars,
  );
