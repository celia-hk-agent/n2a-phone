/** A display budget, not a semantic summary or an execution permission. */
export const ACTION_REQUEST_UNITS = 20;

export function actionRequestUnits(value: string): number {
  return Array.from(value).reduce((total, char) => total + (/^[\x20-\x7e]$/.test(char) ? .55 : 1), 0);
}

/** Never cut a qualifier, negation, amount or time out of a request to make it fit. */
export function shortActionRequest(value: unknown): string | undefined {
  if (typeof value !== 'string' || /[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(value)) return;
  const request = value.trim().replace(/ +/g, ' ');
  if (!request || actionRequestUnits(request) > ACTION_REQUEST_UNITS || /(?:…|\.\.\.)/u.test(request)) return;
  return request;
}
