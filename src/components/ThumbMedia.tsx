import React, { useEffect, useRef, useState } from "react";
import { getCachedThumbUrl, loadThumbnailUrl } from "../api";
import { supportsThumbnail } from "../utils";
import type { FileEntry } from "../types";
import { FileIcon } from "./FileIcon";

interface Props {
  entry: FileEntry;
  iconSize?: number;
  eager?: boolean;
  isAero?: boolean;
}

export const ThumbMedia: React.FC<Props> = ({
  entry,
  iconSize = 36,
  eager = false,
  isAero = false,
}) => {
  const canThumb = supportsThumbnail(entry);
  const [url, setUrl] = useState<string | null>(() =>
    canThumb ? getCachedThumbUrl(entry.path) : null
  );
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!canThumb) {
      setUrl(null);
      return;
    }
    const cached = getCachedThumbUrl(entry.path);
    if (cached) {
      setUrl(cached);
      setFailed(false);
      return;
    }
    setUrl(null);
    setFailed(false);

    let active = true;
    const runLoad = () => {
      loadThumbnailUrl(entry.path).then((loaded) => {
        if (!active) return;
        if (loaded) setUrl(loaded);
        else setFailed(true);
      });
    };

    if (eager) {
      runLoad();
      return () => {
        active = false;
      };
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      runLoad();
      return () => {
        active = false;
      };
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          runLoad();
        }
      },
      { rootMargin: "200px" }
    );
    obs.observe(el);

    return () => {
      active = false;
      obs.disconnect();
    };
  }, [entry.path, canThumb, eager]);

  return (
    <div ref={ref} style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {url && !failed ? (
        <img
          src={url}
          alt={entry.name}
          loading="lazy"
          draggable={false}
          onError={() => setFailed(true)}
        />
      ) : (
        <FileIcon
          category={entry.category}
          name={entry.name}
          isAero={isAero}
          size={isAero ? Math.round(iconSize * 1.25) : iconSize}
        />
      )}
    </div>
  );
};
