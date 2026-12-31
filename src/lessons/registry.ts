import type { LessonModule } from '../types/pattern';

/**
 * 課程登錄表：src/lessons/ 底下檔名是課號（例如 3-2.ts）的檔案會自動被找到，
 * 不需要手動登記。底線開頭的檔案（_xxx.ts）、kit.ts、registry.ts 是共用程式，不算課程。
 * 課程內容在使用者點到那一課時才載入。
 */
const loaders = import.meta.glob<{ default: LessonModule }>('./[0-9]*-[0-9]*.ts');

const idFromPath = (path: string): string => path.replace(/^\.\//, '').replace(/\.ts$/, '');

/** 已經做好的課號 */
export const IMPLEMENTED_LESSON_IDS: ReadonlySet<string> = new Set(Object.keys(loaders).map(idFromPath));

export async function loadLesson(id: string): Promise<LessonModule | null> {
  const loader = loaders[`./${id}.ts`];
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}
