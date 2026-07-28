export interface Segment {
  id: string;
  name: string;
  emoji: string;
  color: string; // Hex color e.g. "#8B5CF6"
  weight?: number; // relative size percentage e.g. 15
  description?: string;
}

export interface NetworkNode {
  id: string;
  name: string;
  segmentId: string;
  radius: number; // Node size (e.g., 3 - 14)
  isHub?: boolean; // Main influencer / key node
  score?: number; // e.g., 0-100 influence score
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface NetworkLink {
  source: string | NetworkNode;
  target: string | NetworkNode;
  weight?: number; // opacity / thickness indicator
}

export interface ClusterData {
  title: string;
  description?: string;
  segments: Segment[];
  nodes: NetworkNode[];
  links: NetworkLink[];
}

export interface GraphSettings {
  nodeCountMultiplier: number; // scale node count
  nodeSizeScale: number; // scale radius
  showLinks: boolean;
  linkOpacity: number;
  showBadges: boolean;
  chargeStrength: number; // force repulsion
  clusterGravity: number; // attraction to segment center
  backgroundColor: string; // white, dark, soft gray
  badgeScale: number;
}
