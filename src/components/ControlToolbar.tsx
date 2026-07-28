import React, { useState } from 'react';
import { GraphSettings } from '../types';
import { 
  Sliders, 
  Eye, 
  EyeOff, 
  Network, 
  CircleDot, 
  Maximize, 
  ChevronUp, 
  ChevronDown 
} from 'lucide-react';

interface Props {
  settings: GraphSettings;
  onChangeSettings: (newSettings: GraphSettings) => void;
  totalNodes: number;
}

export const ControlToolbar: React.FC<Props> = ({
  settings,
  onChangeSettings,
  totalNodes,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const updateSetting = <K extends keyof GraphSettings>(key: K, value: GraphSettings[K]) => {
    onChangeSettings({ ...settings, [key]: value });
  };

  return (
    <div className="absolute bottom-6 left-6 z-20 bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl shadow-xl p-3 text-slate-800 max-w-sm transition-all duration-200">
      
      {/* Mini Summary Header */}
      <div className="flex items-center justify-between space-x-4">
        <div className="flex items-center space-x-2 text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{totalNodes} Bolas (Nodos) en cluster</span>
        </div>

        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 flex items-center space-x-1 text-xs font-medium"
        >
          <Sliders className="w-3.5 h-3.5 text-indigo-600" />
          <span>Ajustes</span>
          {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Expanded Controls Drawer */}
      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-3 text-xs">
          
          {/* Toggle Badges */}
          <div className="flex items-center justify-between">
            <span className="text-slate-600 font-medium">Mostrar Etiquetas de Segmentos</span>
            <button
              onClick={() => updateSetting('showBadges', !settings.showBadges)}
              className={`p-1.5 rounded-xl border transition-colors ${
                settings.showBadges
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
                  : 'bg-slate-100 border-slate-200 text-slate-400'
              }`}
            >
              {settings.showBadges ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          {/* Toggle Network Links */}
          <div className="flex items-center justify-between">
            <span className="text-slate-600 font-medium">Mostrar Conexiones de Red</span>
            <button
              onClick={() => updateSetting('showLinks', !settings.showLinks)}
              className={`p-1.5 rounded-xl border transition-colors ${
                settings.showLinks
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-600'
                  : 'bg-slate-100 border-slate-200 text-slate-400'
              }`}
            >
              <Network className="w-4 h-4" />
            </button>
          </div>

          {/* Node Size Scale Slider */}
          <div>
            <div className="flex justify-between text-[11px] text-slate-500 mb-1">
              <span>Tamaño de las Bolas</span>
              <span className="font-semibold text-slate-800">{settings.nodeSizeScale.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.2"
              step="0.1"
              value={settings.nodeSizeScale}
              onChange={(e) => updateSetting('nodeSizeScale', parseFloat(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          {/* Link Opacity Slider */}
          {settings.showLinks && (
            <div>
              <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                <span>Opacidad de las Líneas</span>
                <span className="font-semibold text-slate-800">{Math.round(settings.linkOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.8"
                step="0.05"
                value={settings.linkOpacity}
                onChange={(e) => updateSetting('linkOpacity', parseFloat(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>
          )}

          {/* Charge Strength / Cluster Repulsion Slider */}
          <div>
            <div className="flex justify-between text-[11px] text-slate-500 mb-1">
              <span>Separación entre Nodos</span>
              <span className="font-semibold text-slate-800">{settings.chargeStrength}</span>
            </div>
            <input
              type="range"
              min="5"
              max="45"
              step="2"
              value={settings.chargeStrength}
              onChange={(e) => updateSetting('chargeStrength', parseInt(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

        </div>
      )}

    </div>
  );
};
