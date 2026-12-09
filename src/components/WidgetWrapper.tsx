import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  GripVertical,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { WidgetConfig } from '../types/analytics';

interface WidgetWrapperProps {
  widget: WidgetConfig;
  index: number;
  totalCount: number;
  isCustomizing: boolean;
  onMove: (index: number, direction: 'up' | 'down') => void;
  onDragReorder: (fromIndex: number, toIndex: number) => void;
  onToggleSpan: (id: WidgetConfig['id']) => void;
  onToggleVisibility: (id: WidgetConfig['id']) => void;
  children: React.ReactNode;
}

export function WidgetWrapper({
  widget,
  index,
  totalCount,
  isCustomizing,
  onMove,
  onDragReorder,
  onToggleSpan,
  onToggleVisibility,
  children,
}: WidgetWrapperProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const spanClass = widget.span === 'full' ? 'lg:col-span-2' : 'lg:col-span-1';

  return (
    <motion.section
      layout
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      draggable={isCustomizing}
      onDragStart={(e) => {
        const dragEvent = e as unknown as React.DragEvent<HTMLElement>;
        dragEvent.dataTransfer?.setData('text/plain', String(index));
        if (dragEvent.dataTransfer) {
          dragEvent.dataTransfer.effectAllowed = 'move';
        }
      }}
      onDragOver={(e) => {
        if (!isCustomizing) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        if (!isCustomizing) return;
        e.preventDefault();
        setIsDragOver(false);
        const fromStr = e.dataTransfer?.getData('text/plain');
        const fromIdx = fromStr ? Number.parseInt(fromStr, 10) : Number.NaN;
        if (Number.isFinite(fromIdx) && fromIdx !== index) {
          onDragReorder(fromIdx, index);
        }
      }}
      className={`${spanClass} glass-panel glass-panel-interactive relative flex flex-col rounded-2xl p-5 ${
        isDragOver
          ? 'border-cyan-400 ring-2 ring-cyan-400/35'
          : isCustomizing
            ? 'border-violet-400/35'
            : ''
      }`}
    >
      <div className="mb-4 flex items-start justify-between gap-4 border-b border-slate-800/80 pb-3.5">
        <div className="flex min-w-0 items-start gap-2.5">
          {isCustomizing && (
            <span
              className="mt-0.5 cursor-grab rounded p-1 text-violet-300 hover:bg-violet-500/15 active:cursor-grabbing"
              title="Drag to rearrange widget"
            >
              <GripVertical className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold tracking-tight text-white">
              {widget.title}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-400">
              {widget.subtitle}
            </p>
          </div>
        </div>

        {isCustomizing && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(index, 'up')}
              title="Move widget earlier"
              className="rounded-md border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={index === totalCount - 1}
              onClick={() => onMove(index, 'down')}
              title="Move widget later"
              className="rounded-md border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-30"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onToggleSpan(widget.id)}
              title={widget.span === 'full' ? 'Switch to half width' : 'Expand to full width'}
              className="rounded-md border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-300"
            >
              {widget.span === 'full' ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onToggleVisibility(widget.id)}
              title="Hide widget"
              className="rounded-md border border-slate-800 bg-slate-900/80 p-1.5 text-slate-400 transition-colors hover:border-rose-400/40 hover:text-rose-300"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div className="flex-1">{children}</div>
    </motion.section>
  );
}
