import { RotateCcw, Ruler } from 'lucide-react';
import type { BodyParams, ParamKey } from '../types/pattern';

interface ParameterPanelProps {
  /** 這一課用得到的尺寸 */
  keys: ParamKey[];
  params: BodyParams;
  onChange: (next: BodyParams) => void;
}

/** 新文化式教科書的示範尺寸 */
export const DEFAULT_PARAMS: Required<BodyParams> = { B: 83, BL: 38, W: 64, SL: 52, H: 91 };

export const PARAM_LIMITS: Record<ParamKey, { min: number; max: number }> = {
  B: { min: 72, max: 112 },
  BL: { min: 33, max: 45 },
  W: { min: 54, max: 100 },
  SL: { min: 44, max: 62 },
  H: { min: 80, max: 120 },
};

const PRESETS: Array<{ label: string; params: Required<BodyParams> }> = [
  { label: 'S', params: { B: 79, BL: 37, W: 60, SL: 51, H: 87 } },
  { label: 'M 標準', params: DEFAULT_PARAMS },
  { label: 'L', params: { B: 88, BL: 39, W: 69, SL: 53, H: 95 } },
  { label: 'LL', params: { B: 94, BL: 40, W: 76, SL: 54, H: 100 } },
];

const FIELDS: Array<{ key: ParamKey; label: string; hint: string }> = [
  { key: 'B', label: '胸圍 B', hint: '過 BP 水平一圈' },
  { key: 'BL', label: '背長', hint: '後頸點到腰圍線' },
  { key: 'W', label: '腰圍 W', hint: '腰最細處一圈' },
  { key: 'H', label: '臀圍 H', hint: '臀最寬處一圈' },
  { key: 'SL', label: '袖長', hint: '肩點到手腕' },
];

export function ParameterPanel({ keys, params, onChange }: ParameterPanelProps) {
  const full: Required<BodyParams> = { ...DEFAULT_PARAMS, ...params };
  const fields = FIELDS.filter((field) => keys.includes(field.key));
  const update = (key: ParamKey, raw: number) => {
    if (!Number.isFinite(raw)) return;
    const { min, max } = PARAM_LIMITS[key];
    const clamped = Math.min(max, Math.max(min, raw));
    onChange({ ...full, [key]: Math.round(clamped * 2) / 2 });
  };

  const same = (a: Required<BodyParams>, b: Required<BodyParams>) =>
    keys.every((key) => a[key] === b[key]);

  if (fields.length === 0) return null;

  return (
    <section
      aria-label="量身尺寸"
      className="min-w-0 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
          <Ruler className="h-4 w-4 text-indigo-600" />
          換成你的尺寸
          <span className="text-xs font-normal text-slate-400">cm，圖和數字會跟著變</span>
        </h2>
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onChange(preset.params)}
              aria-pressed={same(full, preset.params)}
              className={`h-7 rounded-md px-2.5 text-xs font-medium transition-colors ${
                same(full, preset.params)
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
          {!same(full, DEFAULT_PARAMS) && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_PARAMS)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 px-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="h-3 w-3" />
              重設
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-x-6 gap-y-3 md:grid-cols-3">
        {fields.map((field) => {
          const { min, max } = PARAM_LIMITS[field.key];
          return (
            <div key={field.key} className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor={`param-${field.key}`} className="min-w-0 truncate text-[13px] font-medium text-slate-700">
                  {field.label}
                  <span className="ml-1.5 text-[11px] font-normal text-slate-400">{field.hint}</span>
                </label>
                <input
                  id={`param-${field.key}`}
                  type="number"
                  inputMode="decimal"
                  min={min}
                  max={max}
                  step={0.5}
                  value={full[field.key]}
                  onChange={(e) => update(field.key, parseFloat(e.target.value))}
                  className="h-8 w-16 shrink-0 rounded-md border border-slate-200 bg-slate-50 px-1.5 text-right font-mono text-sm font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
              <input
                type="range"
                className="draft-slider"
                aria-label={`${field.label}滑桿`}
                min={min}
                max={max}
                step={0.5}
                value={full[field.key]}
                onChange={(e) => update(field.key, parseFloat(e.target.value))}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
