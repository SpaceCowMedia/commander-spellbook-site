/* The class of a field whose text was put in it that many times by something else than typing: it fades in anew. */
export default function filledText(times: number): string | undefined {
  return times > 0 ? `filled-text-${times % 2}` : undefined;
}
