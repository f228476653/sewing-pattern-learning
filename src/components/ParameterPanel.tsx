import { RotateCcw, Ruler } from 'lucide-react';
import type { BodyParams } from '../types/pattern';

interface ParameterPanelProps {
  params: BodyParams;
  onChange: (next: BodyParams) => void;
}

const DEFAULT_PARAMS: BodyParams = { B: 84, BL: 38, W: 64 };

const PRESETS: Array<{ label: string; params: BodyParams }> = [
  { label: 'S (80)', params: { B: 80, BL: 37, W: 60 } },
  { label: '標準 (84)', params: { B: 84, BL: 38, W: 64 } },
  { label: 'M (88)', params: { B: 88, BL: 39, W: 68 } },
  { label: 'L (94)', params: { B: 94, BL: 40, W: 76 } },
];

export function ParameterPanel({ params, onChange }: ParameterPanelProps) {
  const updateField = (key: keyof BodyParams, value: number, min: number, max: number) => {
    const clamped = Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
    onChange({ ...params, [key]: Math.round(clamped * 2) / 2 });
  };

  const fields: Array<{
    key: keyof BodyParams;
    label: string;
    code: string;
    min: number;
    max: number;
    step: number;
    hint: string;
  }> = [
    {
      key: 'B',
      label: '胸圍',
      code: 'B',
      min: 72,
      max: 112,
      step: 0.5,
      hint: '經 BP 水平繞量',
    },
    {
      key: 'BL',
      label: '背長',
      code: 'BL',
      min: 33,
      max: 45,
      step: 0.5,
      hint: 'BNP 至腰基準帶',
    },
    {
      key: 'W',
      label: '腰圍',
      code: 'W',
      min: 54,
      max: 100,
      step: 0.5,
      hint: '影響 6 道腰褶分配',
    },
  ];

  const isDefault =
    params.B === DEFAULT_PARAMS.B &&
    params.BL === DEFAULT_PARAMS.BL &&
    params.W === DEFAULT_PARAMS.W;

  return (
    <section
      aria-label="即時身體參數設定"
      className="rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ruler className="h-4 w-4 text-indigo-600" />
          <h2 className="text-xs font-semibold tracking-wide text-slate-800">
            即時身體參數（單位：cm）
          </h2>
          <span className="hidden text-[11px] text-slate-400 sm:inline">
            拖曳滑桿即時重算 SVG 圖紙與教學公式
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((preset) => {
            const active =
              params.B === preset.params.B &&
              params.BL === preset.params.BL &&
              params.W === preset.params.W;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange(preset.params)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          {!isDefault && (
            <button
              type="button"
              onClick={() => onChange(DEFAULT_PARAMS)}
              className="ml-1 inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
              title="重設為預設值 (84 / 38 / 64)"
            >
              <RotateCcw className="h-3 w-3" />
              重設
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3 md:gap-5">
        {fields.map((field) => (
          <div key={field.key} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor={`param-${field.key}`}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
              >
                <span>{field.label}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700">
                  {field.code}
                </span>
                <span className="text-[10px] text-slate-400">{field.hint}</span>
              </label>
              <div className="flex items-center gap-1">
                <input
                  id={`param-${field.key}`}
                  type="number"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={params[field.key]}
                  onChange={(e) =>
                    updateField(field.key, parseFloat(e.target.value), field.min, field.max)
                  }
                  className="w-16 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-right font-mono text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                <span className="font-mono text-[10px] text-slate-400">cm</span>
              </div>
            </div>
            <input
              type="range"
              className="draft-slider"
              aria-label={`${field.label}滑桿`}
              min={field.min}
              max={field.max}
              step={field.step}
              value={params[field.key]}
              onChange={(e) =>
                updateField(field.key, parseFloat(e.target.value), field.min, field.max)
              }
            />
          </div>
        ))}
      </div>
    </section>
  );
}
