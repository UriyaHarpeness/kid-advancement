import fs from 'node:fs';
import path from 'node:path';
import type { ContentItem } from '../src/domain/types.ts';
import { validateContentItems } from '../src/content/validator.ts';

const contentDir = path.resolve(process.cwd(), 'src/content');
const packFiles = ['basePack.json', 'homePack.json'];

const allItems: ContentItem[] = [];
for (const file of packFiles) {
  const fullPath = path.join(contentDir, file);
  if (!fs.existsSync(fullPath)) continue;
  const raw = fs.readFileSync(fullPath, 'utf-8');
  const parsed = JSON.parse(raw) as ContentItem[];
  allItems.push(...parsed);
}

const issues = validateContentItems(allItems);
if (issues.length > 0) {
  console.error(`נמצאו ${issues.length} שגיאות תוכן/ניקוד:`);
  for (const issue of issues) {
    console.error(`- [${issue.itemId}] (${issue.field}): ${issue.message}`);
  }
  process.exit(1);
}

console.log(`בדיקת תוכן עברה בהצלחה! נבדקו ${allItems.length} פריטים.`);
