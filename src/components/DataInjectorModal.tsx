import React, { useState } from 'react';
import { ClusterData, Segment } from '../types';
import { PRESET_LIST, generateClusterDataset } from '../data/defaultPresets';
import { 
  X, 
  Plus, 
  Trash2, 
  Code, 
  Sliders, 
  FileSpreadsheet, 
  Sparkles, 
  Copy, 
  Check, 
  Upload, 
  RefreshCw,
  Info
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentData: ClusterData;
  onApplyData: (newData: ClusterData) => void;
}

export const DataInjectorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  currentData,
  onApplyData,
}) => {
  const [activeTab, setActiveTab] = useState<'form' | 'json' | 'csv' | 'presets'>('form');

  // Form State
  const [title, setTitle] = useState(currentData.title || 'My Audience Cluster');
  const [description, setDescription] = useState(currentData.description || '');
  const [segments, setSegments] = useState<Segment[]>([...currentData.segments]);
  const [nodesPerSegment, setNodesPerSegment] = useState(45);

  // JSON State
  const [jsonInput, setJsonInput] = useState(JSON.stringify(currentData, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);

  // CSV State
  const [csvInput, setCsvInput] = useState(`Segment,Emoji,Color,Weight
Retro Gaming,🎮,#8B5CF6,12
Anime & Gaming,🎮,#3B82F6,11
Esports Competitor,🏆,#EF4444,10
LoL Streaming,🕹️,#A855F7,11
Fortnite Streaming,🎥,#06B6D4,10
Gaming News,📰,#84CC16,9
Pro Esports,⚽,#EF4444,8
Sports & Gaming,⚽,#4338CA,11
YouTube Gaming,📷,#F97316,9
Multimedia Creator,🎬,#EAB308,9`);

  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Add Segment in Form
  const handleAddSegment = () => {
    const newSeg: Segment = {
      id: `seg-${Date.now()}`,
      name: `New Segment ${segments.length + 1}`,
      emoji: '🎯',
      color: '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0'),
      weight: 10,
    };
    setSegments([...segments, newSeg]);
  };

  // Delete Segment in Form
  const handleDeleteSegment = (id: string) => {
    if (segments.length <= 1) return;
    setSegments(segments.filter((s) => s.id !== id));
  };

  // Update Segment
  const handleUpdateSegment = (id: string, field: keyof Segment, value: any) => {
    setSegments(
      segments.map((s) => (s.id === id ? { ...s, [field]: value } : s))
    );
  };

  // Submit Form Generation
  const handleApplyForm = () => {
    const generated = generateClusterDataset(title, description, segments, nodesPerSegment);
    onApplyData(generated);
    setJsonInput(JSON.stringify(generated, null, 2));
    onClose();
  };

  // Submit JSON Input
  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!parsed.segments || !Array.isArray(parsed.segments)) {
        throw new Error('JSON missing required "segments" array');
      }
      if (!parsed.nodes || !Array.isArray(parsed.nodes)) {
        throw new Error('JSON missing required "nodes" array');
      }
      onApplyData(parsed);
      setJsonError(null);
      onClose();
    } catch (err: any) {
      setJsonError(err.message || 'Invalid JSON format');
    }
  };

  // Submit CSV Input
  const handleApplyCsv = () => {
    try {
      const lines = csvInput.trim().split('\n');
      if (lines.length <= 1) throw new Error('CSV must contain a header and at least 1 row');

      const parsedSegments: Segment[] = [];
      // Skip header
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map((p) => p.trim());
        if (parts.length >= 1 && parts[0]) {
          parsedSegments.push({
            id: `csv-seg-${i}`,
            name: parts[0],
            emoji: parts[1] || '📌',
            color: parts[2] || '#3b82f6',
            weight: parts[3] ? parseFloat(parts[3]) || 10 : 10,
          });
        }
      }

      if (parsedSegments.length === 0) throw new Error('No valid segments parsed from CSV');

      const generated = generateClusterDataset(title || 'CSV Generated Cluster', 'Imported from CSV', parsedSegments, 40);
      onApplyData(generated);
      onClose();
    } catch (err: any) {
      alert(`CSV Error: ${err.message}`);
    }
  };

  // Copy JSON to Clipboard
  const handleCopyJson = () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(jsonInput).catch(() => {});
      }
    } catch {
      // Ignore clipboard error in restricted iframe environments
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-2xl">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Inyector de Datos Dinámicos</h2>
              <p className="text-xs text-slate-500">
                Personaliza y crea tu propio gráfico de cluster de audiencia con segmentos e influencers
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-100 bg-slate-50/30 px-6 pt-2 space-x-2">
          <button
            onClick={() => setActiveTab('form')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'form'
                ? 'border-indigo-600 text-indigo-600 bg-white shadow-sm'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Editor Visual de Segmentos</span>
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'json'
                ? 'border-indigo-600 text-indigo-600 bg-white shadow-sm'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Code className="w-4 h-4" />
            <span>Editor JSON directo</span>
          </button>
          <button
            onClick={() => setActiveTab('csv')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'csv'
                ? 'border-indigo-600 text-indigo-600 bg-white shadow-sm'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Importar CSV</span>
          </button>
          <button
            onClick={() => setActiveTab('presets')}
            className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-t-xl transition-all border-b-2 ${
              activeTab === 'presets'
                ? 'border-indigo-600 text-indigo-600 bg-white shadow-sm'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Cargar Plantillas Preset</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          
          {/* TAB 1: VISUAL FORM EDITOR */}
          {activeTab === 'form' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Título del Gráfico
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="Ej. Gaming & Esports Audience"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Bolas (Nodos) aprox por segmento: <span className="text-indigo-600 font-bold">{nodesPerSegment}</span>
                  </label>
                  <input
                    type="range"
                    min="15"
                    max="90"
                    value={nodesPerSegment}
                    onChange={(e) => setNodesPerSegment(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </div>

              {/* Segment List */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                    Segmentos de la Comunidad ({segments.length})
                  </h3>
                  <button
                    onClick={handleAddSegment}
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Añadir Segmento</span>
                  </button>
                </div>

                <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                  {segments.map((seg, index) => (
                    <div
                      key={seg.id}
                      className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex flex-wrap sm:flex-nowrap items-center gap-3 transition-all hover:bg-slate-100/60"
                    >
                      <div className="w-6 text-center font-bold text-xs text-slate-400">
                        #{index + 1}
                      </div>

                      {/* Color Picker */}
                      <input
                        type="color"
                        value={seg.color}
                        onChange={(e) => handleUpdateSegment(seg.id, 'color', e.target.value)}
                        className="w-9 h-9 rounded-xl border-0 cursor-pointer p-0 shadow-sm"
                        title="Cambiar color del segmento"
                      />

                      {/* Name */}
                      <input
                        type="text"
                        value={seg.name}
                        onChange={(e) => handleUpdateSegment(seg.id, 'name', e.target.value)}
                        className="flex-1 min-w-[140px] px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500"
                        placeholder="Nombre del Segmento"
                      />

                      {/* Emoji */}
                      <input
                        type="text"
                        value={seg.emoji}
                        onChange={(e) => handleUpdateSegment(seg.id, 'emoji', e.target.value)}
                        className="w-14 text-center px-2 py-1.5 text-sm bg-white border border-slate-200 rounded-xl outline-none"
                        placeholder="Emoji"
                      />

                      {/* Weight */}
                      <div className="flex items-center space-x-1">
                        <span className="text-[11px] text-slate-400">Peso:</span>
                        <input
                          type="number"
                          value={seg.weight || 10}
                          onChange={(e) => handleUpdateSegment(seg.id, 'weight', Number(e.target.value))}
                          className="w-14 px-2 py-1.5 text-xs text-center bg-white border border-slate-200 rounded-xl outline-none"
                          min="1"
                          max="50"
                        />
                      </div>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteSegment(seg.id)}
                        disabled={segments.length <= 1}
                        className="p-1.5 text-slate-400 hover:text-red-500 disabled:opacity-30 rounded-lg hover:bg-white"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: JSON RAW EDITOR */}
          {activeTab === 'json' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-indigo-500" />
                  Inyecta tu estructura JSON completa con `segments`, `nodes` y `links`.
                </span>
                <button
                  onClick={handleCopyJson}
                  className="flex items-center space-x-1 px-2.5 py-1 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? '¡Copiado!' : 'Copiar JSON'}</span>
                </button>
              </div>

              <textarea
                value={jsonInput}
                onChange={(e) => {
                  setJsonInput(e.target.value);
                  setJsonError(null);
                }}
                className="w-full h-80 font-mono text-xs p-4 bg-slate-900 text-indigo-300 rounded-2xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                spellCheck={false}
              />

              {jsonError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold">
                  Error de formato: {jsonError}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CSV IMPORT */}
          {activeTab === 'csv' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600">
                Pega la lista de segmentos en formato CSV (o sube un archivo). El sistema generará automáticamente los nodos y la red de conexiones interconectadas.
              </p>

              <textarea
                value={csvInput}
                onChange={(e) => setCsvInput(e.target.value)}
                className="w-full h-64 font-mono text-xs p-4 bg-slate-50 text-slate-800 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="Segment,Emoji,Color,Weight..."
              />
            </div>
          )}

          {/* TAB 4: PRESETS */}
          {activeTab === 'presets' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PRESET_LIST.map((preset) => (
                <div
                  key={preset.id}
                  onClick={() => {
                    onApplyData(preset.data);
                    setJsonInput(JSON.stringify(preset.data, null, 2));
                    onClose();
                  }}
                  className="p-5 bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl cursor-pointer transition-all hover:shadow-md group flex flex-col justify-between"
                >
                  <div>
                    <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-sm mb-1">
                      {preset.name}
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {preset.data.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                    <span>{preset.data.segments.length} Segmentos</span>
                    <span>~{preset.data.nodes.length} Nodos</span>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancelar
          </button>

          <button
            onClick={
              activeTab === 'form'
                ? handleApplyForm
                : activeTab === 'json'
                ? handleApplyJson
                : activeTab === 'csv'
                ? handleApplyCsv
                : onClose
            }
            className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Generar e Inyectar Gráfico</span>
          </button>
        </div>

      </div>
    </div>
  );
};
