/**
 * 把一課畫成靜態 SVG，方便不開瀏覽器就檢查圖畫得對不對。
 *
 *   npx tsx scripts/render-lesson.ts <課號> [第幾步] [輸出.svg] [B] [背長] [W]
 *
 * 例：npx tsx scripts/render-lesson.ts 3-2 5 /tmp/3-2-5.svg
 * 不給步驟就畫到最後一步。指定的那一步用彩色，之前的步驟用灰色，底圖用淡灰。
 */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import type { LessonModule, PatternShape } from '../src/types/pattern';

const [id, stepArg, outArg, bArg, blArg, wArg] = process.argv.slice(2);
if (!id) {
  console.error('用法：npx tsx scripts/render-lesson.ts <課號> [第幾步] [輸出.svg] [B] [背長] [W]');
  process.exit(1);
}

const mod = (await import(pathToFileURL(resolve(`src/lessons/${id}.ts`)).href)) as { default: LessonModule };
const draft = mod.default.build({
  B: Number(bArg) || 83,
  BL: Number(blArg) || 38,
  W: Number(wArg) || 64,
  SL: 52,
  H: 91,
});
const stepIndex = Math.min(draft.steps.length, Math.max(1, Number(stepArg) || draft.steps.length)) - 1;
const vb = draft.viewBox;
const k = Math.min(3, Math.max(1, vb.width / 63));
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const ACCENT: Record<string, string> = { indigo: '#4F46E5', amber: '#D97706', slate: '#334155' };

function draw(shape: PatternShape, mode: 'base' | 'done' | 'active'): string {
  const active = mode === 'active';
  const color = active ? ACCENT[('accent' in shape && shape.accent) || 'indigo'] : mode === 'base' ? '#94A3B8' : '#334155';
  switch (shape.kind) {
    case 'path': {
      if (!active && shape.transient) return '';
      const dash = shape.dashArray ?? (shape.role === 'construction' ? '0.7 0.5' : '');
      const width = (shape.role === 'construction' ? 0.14 : 0.24 * (shape.strokeWidth ?? 1)) * (active ? 1.4 : 1) * k;
      const fill = active && shape.fill ? shape.fill : 'none';
      return `<path d="${shape.d}" fill="${fill}" stroke="${color}" stroke-width="${width.toFixed(3)}" stroke-dasharray="${dash}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    case 'point': {
      const dx = shape.labelOffset?.dx ?? 0;
      const dy = shape.labelOffset?.dy ?? -0.7;
      const dot = shape.hideDot ? '' : `<circle cx="${shape.x}" cy="${shape.y}" r="${0.28 * k}" fill="${color}"/>`;
      const label = shape.label
        ? `<text x="${shape.x + dx}" y="${shape.y + dy}" text-anchor="${shape.anchor ?? 'middle'}" font-size="${1.15 * k}" font-weight="600" fill="${color}">${esc(shape.label)}</text>`
        : '';
      return dot + label;
    }
    case 'dimension': {
      if (!active && !shape.persist && mode !== 'base') return '';
      const mx = (shape.x1 + shape.x2) / 2 + (shape.offset?.dx ?? 0);
      const my = (shape.y1 + shape.y2) / 2 + (shape.offset?.dy ?? 0);
      const rot = shape.orientation === 'vertical' ? ` transform="rotate(-90 ${mx} ${my})"` : '';
      return `<line x1="${shape.x1}" y1="${shape.y1}" x2="${shape.x2}" y2="${shape.y2}" stroke="${color}" stroke-width="${0.12 * k}"/><text x="${mx}" y="${my}" text-anchor="middle" dominant-baseline="central" font-size="${1.15 * k}" font-weight="600" fill="${color}"${rot}>${esc(shape.text)}</text>`;
    }
    case 'text': {
      if (!active && !shape.persist && mode !== 'base') return '';
      const size = { sm: 1.1, md: 1.3, lg: 1.7 }[shape.size ?? 'sm'] * k;
      return `<text x="${shape.x}" y="${shape.y}" text-anchor="${shape.anchor ?? 'start'}" font-size="${size}" font-weight="600" fill="${color}">${esc(shape.text)}</text>`;
    }
  }
}

const parts: string[] = [];
for (let x = Math.ceil(vb.minX / 5) * 5; x <= vb.minX + vb.width; x += 5) {
  parts.push(`<line x1="${x}" y1="${vb.minY}" x2="${x}" y2="${vb.minY + vb.height}" stroke="#E0DDD3" stroke-width="${0.08 * k}"/>`);
}
for (let y = Math.ceil(vb.minY / 5) * 5; y <= vb.minY + vb.height; y += 5) {
  parts.push(`<line x1="${vb.minX}" y1="${y}" x2="${vb.minX + vb.width}" y2="${y}" stroke="#E0DDD3" stroke-width="${0.08 * k}"/>`);
}
parts.push(`<g opacity="0.6">${(draft.base ?? []).map((s) => draw(s, 'base')).join('')}</g>`);
draft.steps.slice(0, stepIndex).forEach((step) => parts.push(step.shapes.map((s) => draw(s, 'done')).join('')));
parts.push(draft.steps[stepIndex].shapes.map((s) => draw(s, 'active')).join(''));

const pxW = 1200;
const pxH = Math.round((pxW * vb.height) / vb.width);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pxW}" height="${pxH}" viewBox="${vb.minX} ${vb.minY} ${vb.width} ${vb.height}" font-family="'Noto Sans TC','PingFang TC',sans-serif"><rect x="${vb.minX}" y="${vb.minY}" width="${vb.width}" height="${vb.height}" fill="#FAF9F6"/>${parts.join('')}</svg>`;
const out = outArg || `/tmp/lesson-${id}-${stepIndex + 1}.svg`;
writeFileSync(out, svg);
const step = draft.steps[stepIndex];
console.log(`${out}  (${pxW}x${pxH})  步驟 ${step.stepNumber}/${draft.steps.length}：${step.title}`);
