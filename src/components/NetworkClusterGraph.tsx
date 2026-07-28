import React, { useEffect, useRef, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import * as d3 from 'd3';
import { ClusterData, NetworkNode, NetworkLink, Segment, GraphSettings } from '../types';

export interface NetworkClusterGraphRef {
  resetZoom: () => void;
  exportImage: (format: 'png' | 'svg') => void;
  fitToScreen: () => void;
}

interface Props {
  data: ClusterData;
  settings: GraphSettings;
  selectedSegmentId: string | null;
  onSelectSegment: (segmentId: string | null) => void;
  selectedNode: NetworkNode | null;
  onSelectNode: (node: NetworkNode | null) => void;
}

export const NetworkClusterGraph = forwardRef<NetworkClusterGraphRef, Props>(({
  data,
  settings,
  selectedSegmentId,
  onSelectSegment,
  selectedNode,
  onSelectNode,
}, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Simulation & Zoom state references
  const simulationRef = useRef<d3.Simulation<any, any> | null>(null);
  const transformRef = useRef<d3.ZoomTransform>(d3.zoomIdentity);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<HTMLCanvasElement, unknown> | null>(null);

  // Persistent references to data for smooth rendering without simulation restarts
  const nodesRef = useRef<NetworkNode[]>([]);
  const linksRef = useRef<NetworkLink[]>([]);
  
  // Selection and Hover Refs to avoid effect dependencies that restart simulation
  const selectedSegmentIdRef = useRef<string | null>(selectedSegmentId);
  selectedSegmentIdRef.current = selectedSegmentId;

  const selectedNodeRef = useRef<NetworkNode | null>(selectedNode);
  selectedNodeRef.current = selectedNode;

  const [hoveredNode, setHoveredNode] = useState<NetworkNode | null>(null);
  const hoveredNodeRef = useRef<NetworkNode | null>(null);
  hoveredNodeRef.current = hoveredNode;

  const [hoveredSegmentId, setHoveredSegmentId] = useState<string | null>(null);
  const hoveredSegmentIdRef = useRef<string | null>(hoveredSegmentId);
  hoveredSegmentIdRef.current = hoveredSegmentId;
  
  // Segment centroids state for positioning badges
  const [segmentCentroids, setSegmentCentroids] = useState<Record<string, { x: number; y: number }>>({});
  
  const [dimensions, setDimensions] = useState({ width: 900, height: 750 });

  // Handle Resize
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        const { clientWidth, clientHeight } = containerRef.current;
        setDimensions({
          width: clientWidth || 900,
          height: clientHeight || 750,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Map segments for easy lookup
  const segmentMap = React.useMemo(() => {
    const map = new Map<string, Segment>();
    data.segments.forEach((s) => map.set(s.id, s));
    return map;
  }, [data.segments]);

  // Main Render Function for Canvas (drawn on every simulation tick OR hover/selection state change)
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = dimensions;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const transform = transformRef.current;

    // Clear Canvas
    ctx.save();
    ctx.fillStyle = settings.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    // Apply Zoom & Pan Transform
    ctx.translate(transform.x, transform.y);
    ctx.scale(transform.k, transform.k);

    const activeSegId = selectedSegmentIdRef.current || hoveredSegmentIdRef.current;
    const activeNode = selectedNodeRef.current || hoveredNodeRef.current;

    const nodes = nodesRef.current;
    const links = linksRef.current;

    // 1. DRAW LINKS (Curved paths for smooth organic aesthetic)
    if (settings.showLinks) {
      links.forEach((link: any) => {
        const source = link.source;
        const target = link.target;
        if (!source || !target || source.x === undefined || target.x === undefined) return;

        const sourceSeg = segmentMap.get(source.segmentId);
        const isHighlighted = activeNode
          ? (source.id === activeNode.id || target.id === activeNode.id)
          : activeSegId
          ? (source.segmentId === activeSegId || target.segmentId === activeSegId)
          : false;

        const isDimmed = (activeSegId || activeNode) && !isHighlighted;

        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        ctx.beginPath();
        ctx.moveTo(source.x, source.y);

        if (dist > 2) {
          // Curved quadratic path offset perpendicularly
          const curvature = 0.14;
          const midX = (source.x + target.x) / 2;
          const midY = (source.y + target.y) / 2;
          const controlX = midX - (dy / dist) * dist * curvature;
          const controlY = midY + (dx / dist) * dist * curvature;
          ctx.quadraticCurveTo(controlX, controlY, target.x, target.y);
        } else {
          ctx.lineTo(target.x, target.y);
        }

        if (isHighlighted) {
          ctx.strokeStyle = sourceSeg ? sourceSeg.color : '#64748b';
          ctx.globalAlpha = 0.85;
          ctx.lineWidth = 1.6;
        } else if (isDimmed) {
          ctx.strokeStyle = '#e2e8f0';
          ctx.globalAlpha = 0.04;
          ctx.lineWidth = 0.5;
        } else {
          ctx.strokeStyle = sourceSeg ? sourceSeg.color : '#94a3b8';
          ctx.globalAlpha = settings.linkOpacity * 0.45;
          ctx.lineWidth = 0.85;
        }

        ctx.stroke();
      });
    }

    // 2. DRAW NODES
    nodes.forEach((node) => {
      if (node.x === undefined || node.y === undefined) return;

      const seg = segmentMap.get(node.segmentId);
      const nodeColor = seg ? seg.color : '#64748b';
      const radius = node.radius * settings.nodeSizeScale;

      const isNodeSelected = activeNode?.id === node.id;
      const isSegmentMatch = activeSegId ? node.segmentId === activeSegId : false;
      const isConnectedToSelected = activeNode && links.some((l: any) => 
        (l.source.id === activeNode.id && l.target.id === node.id) ||
        (l.target.id === activeNode.id && l.source.id === node.id)
      );

      const isHighlighted = isNodeSelected || isSegmentMatch || isConnectedToSelected;
      const isDimmed = (activeSegId || activeNode) && !isHighlighted;

      ctx.save();
      ctx.beginPath();
      ctx.arc(node.x, node.y, radius, 0, 2 * Math.PI);

      if (isDimmed) {
        ctx.fillStyle = '#cbd5e1';
        ctx.globalAlpha = 0.15;
        ctx.fill();
      } else {
        ctx.globalAlpha = isHighlighted ? 1.0 : 0.9;
        ctx.fillStyle = nodeColor;
        ctx.fill();

        ctx.lineWidth = radius > 6 ? 1.5 : 0.8;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();

        if (isNodeSelected) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, radius + 4, 0, 2 * Math.PI);
          ctx.strokeStyle = nodeColor;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }

      ctx.restore();
    });

    ctx.restore();

    // Compute Segment Perimeter Badge Locations (Projected outside node clusters, never covering balls, never overlapping)
    const safeWidth = Math.max(300, width || 900);
    const safeHeight = Math.max(300, height || 750);
    const centerX = safeWidth / 2;
    const centerY = safeHeight / 2;

    interface ClusterBounds {
      sumX: number;
      sumY: number;
      count: number;
      maxRadius: number;
    }

    const clusterBoundsMap: Record<string, ClusterBounds> = {};

    nodes.forEach((node) => {
      if (node && node.x !== undefined && node.y !== undefined && !isNaN(node.x) && !isNaN(node.y)) {
        if (!clusterBoundsMap[node.segmentId]) {
          clusterBoundsMap[node.segmentId] = { sumX: 0, sumY: 0, count: 0, maxRadius: 0 };
        }
        const cb = clusterBoundsMap[node.segmentId];
        cb.sumX += node.x;
        cb.sumY += node.y;
        cb.count += 1;

        const dx = node.x - centerX;
        const dy = node.y - centerY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > cb.maxRadius) {
          cb.maxRadius = dist;
        }
      }
    });

    const badgeItems: Array<{ id: string; x: number; y: number; w: number; h: number }> = [];

    Object.keys(clusterBoundsMap).forEach((segId) => {
      const cb = clusterBoundsMap[segId];
      if (cb.count > 0) {
        const centroidX = cb.sumX / cb.count;
        const centroidY = cb.sumY / cb.count;

        const dx = centroidX - centerX;
        const dy = centroidY - centerY;
        const angle = Math.atan2(dy, dx);

        const currentScale = transform && transform.k ? Math.max(0.4, transform.k) : 1;
        const clearanceInGraph = 38 / currentScale;
        const radiusInGraph = Math.max(cb.maxRadius + clearanceInGraph, Math.min(safeWidth, safeHeight) * 0.28);

        const projGraphX = centerX + Math.cos(angle) * radiusInGraph;
        const projGraphY = centerY + Math.sin(angle) * radiusInGraph;

        const screenX = (transform?.x || 0) + projGraphX * currentScale;
        const screenY = (transform?.y || 0) + projGraphY * currentScale;

        if (!isNaN(screenX) && !isNaN(screenY)) {
          badgeItems.push({
            id: segId,
            x: screenX,
            y: screenY,
            w: 140,
            h: 38,
          });
        }
      }
    });

    // 2D Screen Space Relaxation to strictly eliminate badge-badge overlaps
    for (let iter = 0; iter < 18; iter++) {
      for (let i = 0; i < badgeItems.length; i++) {
        for (let j = i + 1; j < badgeItems.length; j++) {
          const b1 = badgeItems[i];
          const b2 = badgeItems[j];

          const dx = b2.x - b1.x;
          const dy = b2.y - b1.y;

          const minX = (b1.w + b2.w) * 0.52;
          const minY = (b1.h + b2.h) * 0.55;

          const absDx = Math.abs(dx);
          const absDy = Math.abs(dy);

          if (absDx < minX && absDy < minY) {
            const overlapX = minX - absDx;
            const overlapY = minY - absDy;

            if (overlapX < overlapY) {
              const shift = (dx >= 0 ? 1 : -1) * overlapX * 0.5;
              b1.x -= shift;
              b2.x += shift;
            } else {
              const shift = (dy >= 0 ? 1 : -1) * overlapY * 0.5;
              b1.y -= shift;
              b2.y += shift;
            }
          }
        }
      }
    }

    const updatedCentroids: Record<string, { x: number; y: number }> = {};
    badgeItems.forEach((b) => {
      if (!isNaN(b.x) && !isNaN(b.y)) {
        updatedCentroids[b.id] = { x: b.x, y: b.y };
      }
    });

    setSegmentCentroids((prev) => {
      let changed = false;
      const keys = Object.keys(updatedCentroids);
      if (keys.length !== Object.keys(prev).length) {
        changed = true;
      } else {
        for (const k of keys) {
          if (
            !prev[k] ||
            Math.abs(prev[k].x - updatedCentroids[k].x) > 1.5 ||
            Math.abs(prev[k].y - updatedCentroids[k].y) > 1.5
          ) {
            changed = true;
            break;
          }
        }
      }
      return changed ? updatedCentroids : prev;
    });
  }, [dimensions, settings, segmentMap]);

  // Request redraw without restarting physics when hover / select changes
  useEffect(() => {
    requestAnimationFrame(renderCanvas);
  }, [selectedSegmentId, selectedNode, hoveredNode, hoveredSegmentId, renderCanvas]);

  // Handle Export Image
  const exportImage = useCallback((format: 'png' | 'svg') => {
    try {
      if (!canvasRef.current) return;
      
      if (format === 'png') {
        const canvas = canvasRef.current;
        const dataUrl = canvas.toDataURL('image/png', 1.0);
        const link = document.createElement('a');
        link.download = `${(data.title || 'cluster').toLowerCase().replace(/\s+/g, '-')}-cluster.png`;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        const { width, height } = dimensions;
        let svgString = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
        svgString += `<rect width="100%" height="100%" fill="${settings.backgroundColor}" />`;
        
        const t = transformRef.current || d3.zoomIdentity;
        svgString += `<g transform="translate(${t.x}, ${t.y}) scale(${t.k})">`;
        
        const escapeXml = (str: string) =>
          str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

        if (settings.showLinks) {
          linksRef.current.forEach((link: any) => {
            const source = link.source;
            const target = link.target;
            if (
              source &&
              target &&
              typeof source === 'object' &&
              typeof target === 'object' &&
              source.x !== undefined &&
              target.x !== undefined
            ) {
              const seg = segmentMap.get(source.segmentId);
              const color = seg ? seg.color : '#cbd5e1';
              const dx = target.x - source.x;
              const dy = target.y - source.y;
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist > 2) {
                const curvature = 0.14;
                const midX = (source.x + target.x) / 2;
                const midY = (source.y + target.y) / 2;
                const controlX = midX - (dy / dist) * dist * curvature;
                const controlY = midY + (dx / dist) * dist * curvature;
                svgString += `<path d="M ${source.x} ${source.y} Q ${controlX} ${controlY} ${target.x} ${target.y}" fill="none" stroke="${color}" stroke-opacity="${settings.linkOpacity}" stroke-width="0.8" />`;
              } else {
                svgString += `<line x1="${source.x}" y1="${source.y}" x2="${target.x}" y2="${target.y}" stroke="${color}" stroke-opacity="${settings.linkOpacity}" stroke-width="0.8" />`;
              }
            }
          });
        }

        nodesRef.current.forEach((node: any) => {
          if (!node || node.x === undefined || node.y === undefined) return;
          const seg = segmentMap.get(node.segmentId);
          const color = seg ? seg.color : '#94a3b8';
          const r = (node.radius || 4) * settings.nodeSizeScale;
          svgString += `<circle cx="${node.x}" cy="${node.y}" r="${r}" fill="${color}" stroke="#ffffff" stroke-width="${r > 6 ? 1.5 : 0.8}" />`;
        });

        svgString += `</g>`;

        // Render Segment Pill Badges in SVG screen space
        if (settings.showBadges) {
          data.segments.forEach((segment) => {
            const centroid = segmentCentroids[segment.id];
            if (!centroid) return;
            const label = `${segment.name} ${segment.emoji || ''}`.trim();
            const approxWidth = Math.max(90, label.length * 8 + 24);
            svgString += `<g transform="translate(${centroid.x}, ${centroid.y})">`;
            svgString += `<rect x="${-approxWidth / 2}" y="-16" width="${approxWidth}" height="32" rx="16" fill="#ffffff" stroke="${segment.color}" stroke-width="2.5" />`;
            svgString += `<text x="0" y="4" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="600" fill="#0f172a">${escapeXml(label)}</text>`;
            svgString += `</g>`;
          });
        }

        svgString += `</svg>`;

        const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `${(data.title || 'cluster').toLowerCase().replace(/\s+/g, '-')}-cluster.svg`;
        link.href = url;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (err) {
      console.error('Export error caught safely:', err);
    }
  }, [data, dimensions, settings, segmentMap, segmentCentroids]);

  // Expose imperative methods to parent
  useImperativeHandle(ref, () => ({
    resetZoom: () => {
      if (canvasRef.current && zoomBehaviorRef.current) {
        d3.select(canvasRef.current)
          .transition()
          .duration(500)
          .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
      }
    },
    fitToScreen: () => {
      if (canvasRef.current && zoomBehaviorRef.current) {
        d3.select(canvasRef.current)
          .transition()
          .duration(500)
          .call(zoomBehaviorRef.current.transform, d3.zoomIdentity);
      }
    },
    exportImage,
  }), [exportImage]);

  // Initialize and Run Force Simulation ONLY when dataset or physics settings change
  useEffect(() => {
    if (!canvasRef.current) return;

    const { width, height } = dimensions;
    const centerX = width / 2;
    const centerY = height / 2;

    // Deep clone nodes and links so D3 mutation doesn't break React state
    // Give initial random positions close to center to prevent explosion
    const nodes: NetworkNode[] = data.nodes.map((n) => ({
      ...n,
      x: centerX + (Math.random() - 0.5) * 120,
      y: centerY + (Math.random() - 0.5) * 120,
    }));
    const links: NetworkLink[] = data.links.map((l) => ({ ...l }));

    nodesRef.current = nodes;
    linksRef.current = links;

    // Arrange segment cluster centers in a FILLED DISK layout (inner core + outer ring)
    // so the center is completely filled with nodes and NEVER has a donut hole!
    const clusterCenters: Record<string, { x: number; y: number }> = {};
    const segmentCount = data.segments.length;

    if (segmentCount <= 4) {
      // Small number of segments: tight cluster around center
      data.segments.forEach((seg, idx) => {
        const angle = (idx / segmentCount) * Math.PI * 2;
        clusterCenters[seg.id] = {
          x: centerX + Math.cos(angle) * (Math.min(width, height) * 0.12),
          y: centerY + Math.sin(angle) * (Math.min(width, height) * 0.12),
        };
      });
    } else {
      // 25-30% of segments in inner core, rest on outer ring
      const innerCount = Math.max(2, Math.floor(segmentCount * 0.28));
      const outerCount = segmentCount - innerCount;

      const innerRadius = Math.min(width, height) * 0.08; // Very close to center
      const outerRadius = Math.min(width, height) * 0.23; // Perimeter ring

      data.segments.forEach((seg, idx) => {
        if (idx < innerCount) {
          const angle = (idx / innerCount) * Math.PI * 2;
          clusterCenters[seg.id] = {
            x: centerX + Math.cos(angle) * innerRadius,
            y: centerY + Math.sin(angle) * innerRadius,
          };
        } else {
          const outerIdx = idx - innerCount;
          const angle = (outerIdx / outerCount) * Math.PI * 2 - Math.PI / 2;
          clusterCenters[seg.id] = {
            x: centerX + Math.cos(angle) * outerRadius,
            y: centerY + Math.sin(angle) * outerRadius,
          };
        }
      });
    }

    // Custom force pulling nodes towards their segment center
    const clusterForce = () => {
      return (alpha: number) => {
        nodes.forEach((node) => {
          const target = clusterCenters[node.segmentId];
          if (target) {
            const strength = settings.clusterGravity * alpha;
            node.vx = (node.vx || 0) + (target.x - (node.x || 0)) * strength;
            node.vy = (node.vy || 0) + (target.y - (node.y || 0)) * strength;
          }
        });
      };
    };

    // Global inward gravity to guarantee a solid, filled round cloud with NO hollow center
    const centralInwardGravity = () => {
      return (alpha: number) => {
        nodes.forEach((node) => {
          const dx = centerX - (node.x || 0);
          const dy = centerY - (node.y || 0);
          node.vx = (node.vx || 0) + dx * alpha * 0.025;
          node.vy = (node.vy || 0) + dy * alpha * 0.025;
        });
      };
    };

    // Bounding sphere force keeping nodes in a smooth outer ball
    const boundingSphereForce = () => {
      return (alpha: number) => {
        nodes.forEach((node) => {
          const dx = (node.x || 0) - centerX;
          const dy = (node.y || 0) - centerY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxDist = Math.min(width, height) * 0.38;
          if (dist > maxDist) {
            const excess = dist - maxDist;
            node.vx = (node.vx || 0) - (dx / dist) * excess * alpha * 0.6;
            node.vy = (node.vy || 0) - (dy / dist) * excess * alpha * 0.6;
          }
        });
      };
    };

    // Build D3 Simulation
    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links)
        .id((d: any) => d.id)
        .distance(20)
        .strength(0.3)
      )
      .force('charge', d3.forceManyBody()
        .strength(-settings.chargeStrength)
      )
      .force('center', d3.forceCenter(centerX, centerY).strength(0.08))
      .force('centralInward', centralInwardGravity())
      .force('cluster', clusterForce())
      .force('bounding', boundingSphereForce())
      .force('collide', d3.forceCollide((d: any) => (d.radius * settings.nodeSizeScale) + 1.5).iterations(2));

    simulationRef.current = simulation;

    // Run simulation tick updates
    simulation.on('tick', renderCanvas);

    // Zoom setup
    const zoom = d3.zoom<HTMLCanvasElement, unknown>()
      .scaleExtent([0.3, 5])
      .on('zoom', (event) => {
        transformRef.current = event.transform;
        renderCanvas();
      });

    zoomBehaviorRef.current = zoom;
    d3.select(canvasRef.current).call(zoom as any);

    return () => {
      simulation.stop();
    };
  }, [data, dimensions, settings.chargeStrength, settings.clusterGravity, settings.nodeSizeScale, renderCanvas]);

  // Handle Canvas Mouse Move (Tooltip & Pointer Detection)
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const transform = transformRef.current;
    const graphX = (mouseX - transform.x) / transform.k;
    const graphY = (mouseY - transform.y) / transform.k;

    const nodes = nodesRef.current;
    let foundNode: NetworkNode | null = null;

    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      if (node.x !== undefined && node.y !== undefined) {
        const dx = node.x - graphX;
        const dy = node.y - graphY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= Math.max(node.radius * settings.nodeSizeScale + 3, 6)) {
          foundNode = node;
          break;
        }
      }
    }

    if (foundNode !== hoveredNodeRef.current) {
      setHoveredNode(foundNode);
    }
  };

  // Handle Canvas Click
  const handleCanvasClick = () => {
    if (hoveredNodeRef.current) {
      onSelectNode(hoveredNodeRef.current);
    } else {
      onSelectNode(null);
      onSelectSegment(null);
    }
  };

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-full min-h-[600px] overflow-hidden select-none bg-white flex items-center justify-center"
    >
      {/* HTML5 Canvas for ultra-fast node rendering */}
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onClick={handleCanvasClick}
        className="absolute inset-0 cursor-grab active:cursor-grabbing w-full h-full"
      />

      {/* Floating Segment Pill Badges */}
      {settings.showBadges && data.segments.map((segment) => {
        const centroid = segmentCentroids[segment.id];
        if (!centroid || isNaN(centroid.x) || isNaN(centroid.y)) return null;

        const isSelected = selectedSegmentId === segment.id;
        const isHovered = hoveredSegmentId === segment.id;
        const isDimmed = (selectedSegmentId || hoveredSegmentId) && !isSelected && !isHovered;

        return (
          <div
            key={segment.id}
            onClick={(e) => {
              e.stopPropagation();
              onSelectSegment(isSelected ? null : segment.id);
            }}
            onMouseEnter={() => setHoveredSegmentId(segment.id)}
            onMouseLeave={() => setHoveredSegmentId(null)}
            style={{
              left: `${centroid.x}px`,
              top: `${centroid.y}px`,
              borderColor: segment.color,
              transform: `translate(-50%, -50%) scale(${isSelected || isHovered ? 1.08 : 1})`,
            }}
            className={`absolute z-10 cursor-pointer transition-all duration-200 ease-out flex items-center space-x-1.5 px-3 py-1.5 bg-white border-[2.5px] rounded-2xl shadow-lg hover:shadow-xl ${
              isDimmed ? 'opacity-30 filter grayscale-[40%]' : 'opacity-100'
            } ${isSelected ? 'ring-2 ring-offset-2 ring-slate-800 shadow-2xl scale-110' : ''}`}
          >
            <span className="text-slate-900 font-semibold text-xs sm:text-sm tracking-tight whitespace-nowrap">
              {segment.name}
            </span>
            <span className="text-sm sm:text-base leading-none">
              {segment.emoji}
            </span>
          </div>
        );
      })}

      {/* Hover Node Tooltip */}
      {hoveredNode && hoveredNode.x !== undefined && hoveredNode.y !== undefined && (() => {
        const t = transformRef.current || d3.zoomIdentity;
        const leftPos = (t.x || 0) + (hoveredNode.x || 0) * (t.k || 1);
        const topPos = (t.y || 0) + (hoveredNode.y || 0) * (t.k || 1) - 45;
        if (isNaN(leftPos) || isNaN(topPos)) return null;

        return (
          <div 
            className="pointer-events-none absolute z-30 px-3 py-2 bg-slate-900/90 backdrop-blur-md text-white text-xs rounded-xl shadow-2xl transition-opacity border border-slate-700/50"
            style={{
              left: `${leftPos}px`,
              top: `${topPos}px`,
              transform: 'translate(-50%, -100%)',
            }}
          >
            <div className="font-semibold text-slate-100 flex items-center space-x-1.5">
              <span 
                className="w-2.5 h-2.5 rounded-full inline-block" 
                style={{ backgroundColor: segmentMap.get(hoveredNode.segmentId)?.color }}
              />
              <span>{hoveredNode.name}</span>
            </div>
            <div className="text-slate-400 text-[11px] mt-0.5 flex items-center justify-between gap-3">
              <span>Segment: <strong className="text-slate-200">{segmentMap.get(hoveredNode.segmentId)?.name}</strong></span>
              <span>Score: <strong className="text-amber-400">{hoveredNode.score || 'N/A'}</strong></span>
            </div>
          </div>
        );
      })()}
    </div>
  );
});

NetworkClusterGraph.displayName = 'NetworkClusterGraph';
