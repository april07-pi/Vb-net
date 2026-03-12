const OFFLINE_QUEUE_KEY = "kodemamas_offline_queue";
const COURSE_PACK_PREFIX = "kodemamas_course_pack_";

const safeRead = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const getOfflineQueue = () => safeRead(OFFLINE_QUEUE_KEY, []);

export const addOfflineCompletion = (completion) => {
  const queue = getOfflineQueue();
  const dedupeKey = `${completion.course_id}:${completion.lesson_id}`;
  if (!queue.some((item) => `${item.course_id}:${item.lesson_id}` === dedupeKey)) {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify([...queue, completion]));
  }
};

export const clearOfflineQueue = () => {
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify([]));
};

export const saveCoursePack = (courseId, packPayload) => {
  localStorage.setItem(`${COURSE_PACK_PREFIX}${courseId}`, JSON.stringify(packPayload));
};

export const getCoursePack = (courseId) => safeRead(`${COURSE_PACK_PREFIX}${courseId}`, null);

export const listDownloadedPacks = () => {
  const packs = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (!key?.startsWith(COURSE_PACK_PREFIX)) continue;
    const courseId = key.replace(COURSE_PACK_PREFIX, "");
    const value = safeRead(key, null);
    if (value) {
      packs.push({
        courseId,
        lessonCount: value.lessons?.length || 0,
        downloadedAt: value.downloaded_at,
      });
    }
  }
  return packs;
};
