import type { MimeKey } from "./iana/mimeKeys.js";
import { mimeList, lastUpdated, type MimeList } from "./iana/mimeList.js";

type MimeMapKey = keyof MimeList;
export type TopLevelMediaType = keyof MimeList;

type MediaTypeSearchResult = {
  topLevelMediaType: string;
  mediaType: string;
  lastUpdated: string;
};

function createMediaTypeSearchResult(
  topLevelMediaType: TopLevelMediaType,
  mediaType: string,
): MediaTypeSearchResult {
  return {
    topLevelMediaType,
    mediaType,
    lastUpdated,
  };
}

function isTopLevelMediaType(value: string): value is TopLevelMediaType {
  return Object.hasOwn(mimeList, value);
}

export function searchMediaType(key: MimeKey):
  | {
      topLevelMediaType: string;
      mediaType: string;
      lastUpdated: string;
    }
  | undefined {
  const topLevelKeys = Object.keys(mimeList);
  for (const topLevelKey of topLevelKeys) {
    const subKeys = Object.keys(mimeList[topLevelKey as MimeMapKey]);
    for (const subKey of subKeys) {
      if (subKey === key) {
        return createMediaTypeSearchResult(
          topLevelKey as TopLevelMediaType,
          mimeList[topLevelKey as MimeMapKey][subKey] as string,
        );
      }
    }
  }

  return undefined;
}

export function searchFullMediaType(mediaType: string):
  | {
      topLevelMediaType: string;
      mediaType: string;
      lastUpdated: string;
    }
  | undefined {
  const separatorIndex = mediaType.indexOf("/");
  if (separatorIndex <= 0 || separatorIndex !== mediaType.lastIndexOf("/")) {
    return undefined;
  }

  const topLevelMediaType = mediaType.slice(0, separatorIndex);
  const subtype = mediaType.slice(separatorIndex + 1);
  if (!subtype || !isTopLevelMediaType(topLevelMediaType)) {
    return undefined;
  }

  const matchedMediaType = mimeList[topLevelMediaType][subtype];
  if (!matchedMediaType) {
    return undefined;
  }

  return createMediaTypeSearchResult(topLevelMediaType, matchedMediaType);
}
