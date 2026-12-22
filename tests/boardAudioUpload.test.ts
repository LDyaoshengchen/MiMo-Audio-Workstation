import { afterEach, expect, it, vi } from "vitest";
import { createBoardUploader } from "../src/utils/boardAudioUpload";

afterEach(() => { vi.unstubAllGlobals(); });

const clip = (data: string) => ({ fileName: "01.wav", audioDataUrl: "data:audio/wav;base64," + data });

it("sends distinct same-name clips separately, reuses duplicates and preserves the backup", async () => {
  const upload = createBoardUploader();
  const post = vi.fn(async (_url: string, init: RequestInit) => {
    const { source } = JSON.parse(String(init.body));
    return Response.json({ url: "/api/audio-cache/" + source.split(",")[1] });
  });
  vi.stubGlobal("fetch", post);
  const board = { nodes: [{ data: { artifact: clip("AAAA"), batchRows: [{ artifacts: [clip("BBBB")] }],
    audioAssets: [{ dataUrl: clip("AAAA").audioDataUrl }], image: { dataUrl: "data:image/png;base64,AAAA" }
  } }], stashItems: [clip("BBBB")] };
  const saved = await upload(board);
  expect(JSON.stringify(saved)).not.toContain("data:audio");
  expect(JSON.stringify(saved)).toContain("data:image/png");
  expect(JSON.stringify(saved)).toContain("/api/audio-cache/AAAA");
  expect(JSON.stringify(saved)).toContain("/api/audio-cache/BBBB");
  expect(await upload(board)).toEqual(saved);
  expect(post).toHaveBeenCalledTimes(2);
  expect(board.nodes[0].data.artifact).toEqual(clip("AAAA"));
});

it("keeps original audio after a partial failure and retries", async () => {
  const upload = createBoardUploader();
  const ok = () => Response.json({ url: "/api/audio-cache/test.wav" });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(ok()).mockResolvedValueOnce(
    Response.json({ error: "disk full" }, { status: 500 })).mockImplementation(ok));
  const board = { stashItems: [clip("AAAA"), clip("BBBB")] };
  await expect(upload(board)).rejects.toThrow("disk full");
  expect(board.stashItems).toEqual([clip("AAAA"), clip("BBBB")]);
  expect(JSON.stringify(await upload(board))).not.toContain("data:audio");
});
