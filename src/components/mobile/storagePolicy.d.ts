export const defaultShare: number
export function readShare(): number
export function saveShare(share: number): void
export function storageBounds(
  usage: number,
  quota: number,
  share?: number,
): { minimum: number; maximum: number; limit: number }
export function storageIssue(error: unknown): string | null
