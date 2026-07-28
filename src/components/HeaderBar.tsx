import React from 'react';
import { ClusterData, GraphSettings } from '../types';
import { PRESET_LIST } from '../data/defaultPresets';
import { 
  Sparkles, 
  Download, 
  RotateCcw, 
  ZoomIn, 
  ZoomOut, 
  Maximize2,
  Share2,
  Eye,
  Sliders,
  Layers
} from 'lucide-react';

interface Props {
  data: ClusterData;
  onSelectPreset: (presetData: ClusterData) => void;
  onOpenInjector: () => void;
  onExport: (format: 'png' | 'svg') => void;
  onResetZoom: () => void;
  selectedSegmentCount: number;
}

export const HeaderBar: React.FC<Props> = ({
  data,
  onSelectPreset,
  onOpenInjector,
  onExport,
  onResetZoom,
  selectedSegmentCount,
}) => {
  return (
    <header className="px-6 py-4 bg-white/90 backdrop-blur-md border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-4 z-20 shadow-xs">
      
      {/* Title & Metadata */}
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
          <Layers className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span>{data.title}</span>
            <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-indigo-50 text-indigo-600 rounded-full border border-indigo-100">
              {data.segments.length} Segmentos
            </span>
          </h1>
          <p className="text-xs text-slate-500 truncate max-w-md">
            {data.description || 'Gráfico de clusters interconectados con datos dinámicos inyectables.'}
          </p>
        </div>
      </div>

      {/* Actions & Preset Dropdown */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        
        {/* Preset selector */}
        <select
          onChange={(e) => {
            const found = PRESET_LIST.find((p) => p.id === e.target.value);
            if (found) onSelectPreset(found.data);
          }}
          className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-xl text-slate-700 outline-none cursor-pointer transition-colors"
        >
          {PRESET_LIST.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.name}
            </option>
          ))}
        </select>

        {/* Dynamic Data Injector Button */}
        <button
          onClick={onOpenInjector}
          className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold text-xs rounded-xl shadow-md shadow-indigo-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <Sparkles className="w-4 h-4" />
          <span>Inyectar Datos Dinámicos</span>
        </button>

        {/* Export Buttons (PNG and SVG) */}
        <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => onExport('png')}
            className="flex items-center space-x-1 px-2.5 py-1.5 bg-white hover:bg-slate-200/80 text-slate-800 font-semibold text-xs rounded-lg transition-all shadow-2xs hover:shadow-xs"
            title="Exportar imagen rasterizada PNG"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>PNG</span>
          </button>
          <button
            onClick={() => onExport('svg')}
            className="flex items-center space-x-1 px-2.5 py-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold text-xs rounded-lg transition-all shadow-xs hover:scale-[1.02] active:scale-[0.98]"
            title="Exportar gráfico vectorial SVG"
          >
            <Download className="w-3.5 h-3.5 text-indigo-100" />
            <span>Exportar SVG</span>
          </button>
        </div>

        {/* Reset Zoom Button */}
        <button
          onClick={onResetZoom}
          title="Restablecer Vista Zoom"
          className="p-2 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

      </div>

    </header>
  );
};
