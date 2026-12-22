type RecordValue = Record<string, unknown>;

// Only visit audio fields. User text and image data URLs must remain untouched.
export async function offloadBoardAudio(board: RecordValue, store: (source: string, name: unknown) => Promise<string>) {
  let count = 0;
  async function visit(value: unknown): Promise<void> {
    if (!value || typeof value !== "object") return;
    const record = value as RecordValue;
    for (const [key, child] of Object.entries(record)) {
      if (child && typeof child === "object") await visit(child);
      else if (typeof child === "string" && /^(audioDataUrl|refAudioUrl|dataUrl)$/.test(key)
        && /^data:(audio\/[^;,]+|application\/octet-stream)?;base64,/i.test(child)) {
        record[key] = await store(child, key === "refAudioUrl" ? record.refAudioName : record.fileName ?? record.name);
        count++;
      }
    }
  }
  await visit(board.nodes);
  await visit(board.stashItems);
  return count;
}
