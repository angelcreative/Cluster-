import React, { useState, useRef, Component, ReactNode } from 'react';
import { ClusterData, GraphSettings, NetworkNode, Segment } from './types';
import { GAMING_PRESET } from './data/defaultPresets';
import { NetworkClusterGraph, NetworkClusterGraphRef } from './components/NetworkClusterGraph';
import { HeaderBar } from './components/HeaderBar';
import { DataInjectorModal } from './components/DataInjectorModal';
import { NodeDetailDrawer } from './components/NodeDetailDrawer';
import { ControlToolbar } from './components/ControlToolbar';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen flex flex-col items-center justify-center bg-slate-900 text-white p-6 text-center">
          <h2 className="text-xl font-bold mb-2">Algo salió mal en la visualización</h2>
          <p className="text-sm text-slate-400 mb-4 max-w-md">
            Ocurrió un problema inesperado. Puedes reiniciar la vista para recuperar el clúster.
          </p>
          <button
            onClick={() => {
              (this as any).setState({ hasError: false });
              window.location.reload();
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-lg transition-all"
          >
            Recargar Aplicación
          </button>
        </div>
      );
    }
    return (this as any).props.children;
  }
}

export default function App() {
  const [clusterData, setClusterData] = useState<ClusterData>(GAMING_PRESET);
  
  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(null);

  const [isInjectorOpen, setIsInjectorOpen] = useState(false);

  const [settings, setSettings] = useState<GraphSettings>({
    nodeCountMultiplier: 1.0,
    nodeSizeScale: 1.0,
    showLinks: true,
    linkOpacity: 0.35,
    showBadges: true,
    chargeStrength: 16,
    clusterGravity: 0.08,
    backgroundColor: '#ffffff',
    badgeScale: 1.0,
  });

  const graphRef = useRef<NetworkClusterGraphRef>(null);

  // Selected Segment Object
  const selectedSegment = selectedSegmentId
    ? clusterData.segments.find((s) => s.id === selectedSegmentId) || null
    : selectedNode
    ? clusterData.segments.find((s) => s.id === selectedNode.segmentId) || null
    : null;

  // Nodes in selected segment
  const allNodesInSegment = selectedSegment
    ? clusterData.nodes.filter((n) => n.segmentId === selectedSegment.id)
    : [];

  return (
    <ErrorBoundary>
      <div className="w-screen h-screen flex flex-col bg-white overflow-hidden font-sans select-none">
        
        {/* Top Header Bar */}
        <HeaderBar
          data={clusterData}
          onSelectPreset={(preset) => {
            setClusterData(preset);
            setSelectedSegmentId(null);
            setSelectedNode(null);
          }}
          onOpenInjector={() => setIsInjectorOpen(true)}
          onExport={(format) => graphRef.current?.exportImage(format)}
          onResetZoom={() => graphRef.current?.resetZoom()}
          selectedSegmentCount={clusterData.segments.length}
        />

        {/* Main Interactive Canvas Area */}
        <main className="flex-1 relative w-full h-full overflow-hidden bg-white">
          
          <NetworkClusterGraph
            ref={graphRef}
            data={clusterData}
            settings={settings}
            selectedSegmentId={selectedSegmentId}
            onSelectSegment={(segId) => {
              setSelectedSegmentId(segId);
              if (segId !== selectedSegmentId) setSelectedNode(null);
            }}
            selectedNode={selectedNode}
            onSelectNode={(node) => {
              setSelectedNode(node);
              if (node) setSelectedSegmentId(node.segmentId);
            }}
          />

          {/* Floating Physics & Display Controls */}
          <ControlToolbar
            settings={settings}
            onChangeSettings={setSettings}
            totalNodes={clusterData.nodes.length}
          />

          {/* Selected Node or Segment Inspector Drawer */}
          <NodeDetailDrawer
            selectedNode={selectedNode}
            selectedSegment={selectedSegment}
            allNodesInSegment={allNodesInSegment}
            onClose={() => {
              setSelectedNode(null);
              setSelectedSegmentId(null);
            }}
            onSelectNode={(node) => setSelectedNode(node)}
          />

        </main>

        {/* Bottom Segment Legend Strip */}
        <footer className="px-6 py-3 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between overflow-x-auto gap-3 text-xs z-10">
          <div className="flex items-center space-x-1.5 flex-shrink-0 text-slate-500 font-medium">
            <span>Segmentos ({clusterData.segments.length}):</span>
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto py-1 scrollbar-none">
            {clusterData.segments.map((segment) => {
              const isSelected = selectedSegmentId === segment.id;
              return (
                <button
                  key={segment.id}
                  onClick={() => {
                    if (isSelected) {
                      setSelectedSegmentId(null);
                      setSelectedNode(null);
                    } else {
                      setSelectedSegmentId(segment.id);
                      setSelectedNode(null);
                    }
                  }}
                  style={{
                    borderColor: segment.color,
                    backgroundColor: isSelected ? `${segment.color}15` : 'white',
                  }}
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-xl border-[2px] font-semibold text-xs transition-all whitespace-nowrap hover:scale-105 ${
                    isSelected ? 'shadow-md ring-2 ring-slate-800' : 'text-slate-700 hover:shadow-xs'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: segment.color }}
                  />
                  <span>{segment.name}</span>
                  <span>{segment.emoji}</span>
                </button>
              );
            })}
          </div>

          {selectedSegmentId && (
            <button
              onClick={() => {
                setSelectedSegmentId(null);
                setSelectedNode(null);
              }}
              className="text-indigo-600 hover:text-indigo-800 font-bold text-xs underline whitespace-nowrap flex-shrink-0"
            >
              Limpiar Filtro
            </button>
          )}
        </footer>

        {/* Dynamic Data Injector Modal */}
        <DataInjectorModal
          isOpen={isInjectorOpen}
          onClose={() => setIsInjectorOpen(false)}
          currentData={clusterData}
          onApplyData={(newData) => {
            setClusterData(newData);
            setSelectedSegmentId(null);
            setSelectedNode(null);
          }}
        />

      </div>
    </ErrorBoundary>
  );
}
