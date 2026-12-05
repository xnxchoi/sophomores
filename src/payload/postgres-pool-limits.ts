// Per-process limits agreed with the VPS lane: site plus its six auxiliary pools <= 8.
export const postgresPoolLimits = {
  site: 2, member: 1, legacyMember: 1, recovery: 1, phone: 1, preLaunch: 1, reconciliation: 1,
  keyJob: 3, keyQueueRead: 2,
} as const;
