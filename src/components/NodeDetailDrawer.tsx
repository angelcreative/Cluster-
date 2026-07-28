import React from 'react';
import { NetworkNode, Segment } from '../types';
import { X, Award, Users, Share2, ArrowRight } from 'lucide-react';

interface Props {
  selectedNode: NetworkNode | null;
  selectedSegment: Segment | null;
  allNodesInSegment: NetworkNode[];
  onClose: () => void;
  onSelectNode: (node: NetworkNode) => void;
}

export const NodeDetailDrawer: React.FC<Props> = ({
  selectedNode,
  selectedSegment,
  allNodesInSegment,
  onClose,
  onSelectNode,
}) => {
  if (!selectedNode && !selectedSegment) return null;

  return (
    <div className="absolute top-4 right-4 z-30 w-80 max-w-[calc(100vw-2rem)] bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/80 p-4 animate-in slide-in-from-right duration-200">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
        <div className="flex items-center space-x-2">
          {selectedSegment && (
            <span
              className="w-3.5 h-3.5 rounded-full inline-block shadow-sm"
              style={{ backgroundColor: selectedSegment.color }}
            />
          )}
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {selectedNode ? 'Detalle de Nodo' : 'Segmento de Audiencia'}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* SELECTED NODE VIEW */}
      {selectedNode && (
        <div className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 leading-tight">
              {selectedNode.name}
            </h3>
            {selectedSegment && (
              <div 
                className="inline-flex items-center space-x-1.5 px-2.5 py-1 mt-2 rounded-xl border text-xs font-semibold"
                style={{
                  borderColor: selectedSegment.color,
                  color: selectedSegment.color,
                  backgroundColor: `${selectedSegment.color}10`,
                }}
              >
                <span>{selectedSegment.name}</span>
                <span>{selectedSegment.emoji}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Radio / Tamaño</span>
              <span className="text-slate-800 font-bold text-sm">{selectedNode.radius}px</span>
            </div>
            <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 block text-[10px] uppercase font-semibold">Score de Relevancia</span>
              <span className="text-amber-500 font-bold text-sm">{selectedNode.score || 50}/100</span>
            </div>
          </div>

          {selectedNode.isHub && (
            <div className="p-2.5 bg-amber-50 border border-amber-200/60 rounded-xl flex items-center space-x-2 text-xs text-amber-800 font-medium">
              <Award className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>Nodo Influenciador Principal del Segmento</span>
            </div>
          )}
        </div>
      )}

      {/* SEGMENT OVERVIEW */}
      {!selectedNode && selectedSegment && (
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <div
              className="px-3 py-1.5 rounded-2xl border-[2.5px] bg-white font-bold text-slate-900 text-sm shadow-sm flex items-center space-x-2"
              style={{ borderColor: selectedSegment.color }}
            >
              <span>{selectedSegment.name}</span>
              <span>{selectedSegment.emoji}</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs flex items-center justify-between">
            <span className="text-slate-500 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-slate-400" />
              Total de Nodos en Segmento
            </span>
            <span className="font-bold text-slate-900">{allNodesInSegment.length}</span>
          </div>

          {/* Key Influencers in this segment */}
          <div>
            <h4 className="text-xs font-bold text-slate-700 mb-2">
              Principales Nodos del Segmento
            </h4>
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {allNodesInSegment
                .sort((a, b) => (b.score || 0) - (a.score || 0))
                .slice(0, 6)
                .map((node) => (
                  <div
                    key={node.id}
                    onClick={() => onSelectNode(node)}
                    className="p-2 bg-slate-50 hover:bg-indigo-50/50 border border-slate-100 hover:border-indigo-200 rounded-xl text-xs cursor-pointer flex items-center justify-between transition-colors group"
                  >
                    <span className="font-medium text-slate-800 group-hover:text-indigo-600 truncate">
                      {node.name}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
