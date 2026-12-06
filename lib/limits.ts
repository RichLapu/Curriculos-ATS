/** Limites de entrada: protegem a cota da API contra payloads abusivos. */
export const LIMITS = {
  resumeMin: 50,
  resumeMax: 20_000,
  jobDescriptionMax: 8_000,
} as const;
