import { offloadBoardAudio } from "../../shared/boardAudio";

export function createBoardUploader() {
  // Retain only the last board's audio. A failed PUT must leave its original snapshot exportable.
  let previous = new Map<string, string>();
  return async (snapshot: Record<string, unknown>) => {
    if (!Array.isArray(snapshot.nodes) && !Array.isArray(snapshot.stashItems)) return snapshot;
    const copy = structuredClone(snapshot);
    const current = new Map<string, string>();
    await offloadBoardAudio(copy, async (source, name) => {
      let url = current.get(source) ?? previous.get(source);
      if (!url) {
        const response = await fetch("/api/board-audio", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ source, name })
        });
        if (response.status === 413) throw new Error("单条音频过大，请先导出未保存备份并缩短音频。");
        const result = await response.json();
        if (!response.ok || typeof result.url !== "string" || !result.url.startsWith("/api/audio-cache/")) {
          throw new Error(result.error || "音频写入失败，请检查存储目录和磁盘空间。");
        }
        url = result.url as string;
      }
      current.set(source, url);
      return url;
    });
    previous = current;
    return copy;
  };
}
