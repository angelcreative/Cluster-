import { ClusterData, Segment, NetworkNode, NetworkLink } from '../types';

// Helper to generate dense cluster nodes and intra/inter cluster links
export function generateClusterDataset(
  title: string,
  description: string,
  segments: Segment[],
  nodesPerSegmentCount: number = 45
): ClusterData {
  const nodes: NetworkNode[] = [];
  const links: NetworkLink[] = [];

  const segmentNodeMap: Record<string, NetworkNode[]> = {};

  segments.forEach((seg, segIdx) => {
    segmentNodeMap[seg.id] = [];
    const count = Math.round(nodesPerSegmentCount * (seg.weight ? seg.weight / 10 : 1));

    // Create 2-4 key hub nodes (larger circles) per segment
    const hubCount = Math.min(4, Math.max(2, Math.floor(count / 10)));
    
    for (let i = 0; i < count; i++) {
      const isHub = i < hubCount;
      const radius = isHub
        ? Math.floor(8 + Math.random() * 6) // 8 to 14px
        : Math.floor(3.5 + Math.random() * 3.5); // 3.5 to 7px

      const nodeName = isHub
        ? `${seg.name} Key Voice #${i + 1}`
        : `${seg.name} Member #${i + 1}`;

      const node: NetworkNode = {
        id: `${seg.id}-node-${i}`,
        name: nodeName,
        segmentId: seg.id,
        radius,
        isHub,
        score: isHub ? Math.floor(75 + Math.random() * 25) : Math.floor(20 + Math.random() * 55),
      };

      nodes.push(node);
      segmentNodeMap[seg.id].push(node);
    }
  });

  // Generate dense internal cluster links + inter-cluster adjacent links
  segments.forEach((seg, sIdx) => {
    const segNodes = segmentNodeMap[seg.id];
    
    // Connect nodes within the same segment
    for (let i = 0; i < segNodes.length; i++) {
      const nodeA = segNodes[i];
      // Hubs connect to many nodes
      const maxConnections = nodeA.isHub ? Math.min(12, segNodes.length - 1) : Math.min(4, segNodes.length - 1);
      
      for (let c = 0; c < maxConnections; c++) {
        const targetIdx = (i + 1 + Math.floor(Math.random() * (segNodes.length - 1))) % segNodes.length;
        const nodeB = segNodes[targetIdx];
        if (nodeA.id !== nodeB.id) {
          links.push({
            source: nodeA.id,
            target: nodeB.id,
            weight: nodeA.isHub || nodeB.isHub ? 0.8 : 0.4,
          });
        }
      }
    }

    // Connect to adjacent segments (circular & cross connections)
    const adjacentSegIdx1 = (sIdx + 1) % segments.length;
    const adjacentSegIdx2 = (sIdx + 2) % segments.length;
    
    [adjacentSegIdx1, adjacentSegIdx2].forEach((adjIdx) => {
      const targetSeg = segments[adjIdx];
      const adjNodes = segmentNodeMap[targetSeg.id];
      if (adjNodes && adjNodes.length > 0) {
        // Connect 8-15 nodes across border
        const crossLinkCount = Math.floor(6 + Math.random() * 8);
        for (let k = 0; k < crossLinkCount; k++) {
          const srcNode = segNodes[Math.floor(Math.random() * segNodes.length)];
          const tgtNode = adjNodes[Math.floor(Math.random() * adjNodes.length)];
          links.push({
            source: srcNode.id,
            target: tgtNode.id,
            weight: 0.25,
          });
        }
      }
    });
  });

  return {
    title,
    description,
    segments,
    nodes,
    links,
  };
}

// 1. EXACT REPLICA OF THE USER'S AUDIENSE CLUSTER IMAGE
export const GAMING_AUDIENCE_PRESET_SEGMENTS: Segment[] = [
  { id: 'retro-gaming', name: 'Retro Gaming', emoji: '🎮', color: '#8B5CF6', weight: 12 },
  { id: 'anime-gaming', name: 'Anime & Gaming', emoji: '🎮', color: '#3B82F6', weight: 11 },
  { id: 'esports-competitor', name: 'Esports Competitor', emoji: '🏆', color: '#EF4444', weight: 10 },
  { id: 'lol-streaming', name: 'LoL Streaming', emoji: '🕹️', color: '#A855F7', weight: 11 },
  { id: 'fortnite-streaming', name: 'Fortnite Streaming', emoji: '🎥', color: '#06B6D4', weight: 10 },
  { id: 'gaming-news', name: 'Gaming News', emoji: '📰', color: '#84CC16', weight: 9 },
  { id: 'pro-esports', name: 'Pro Esports', emoji: '⚽', color: '#EF4444', weight: 8 },
  { id: 'sports-gaming', name: 'Sports & Gaming', emoji: '⚽', color: '#4338CA', weight: 11 },
  { id: 'youtube-gaming', name: 'YouTube Gaming', emoji: '📷', color: '#F97316', weight: 9 },
  { id: 'multimedia-creator', name: 'Multimedia Creator', emoji: '🎬', color: '#EAB308', weight: 9 },
];

export const GAMING_PRESET = generateClusterDataset(
  'Gaming & Esports Audience Cluster',
  'Audiense Intelligence segmentation graph showing 10 interconnected gaming communities.',
  GAMING_AUDIENCE_PRESET_SEGMENTS,
  45
);

// 2. TECH & AI INNOVATORS PRESET
export const TECH_AI_SEGMENTS: Segment[] = [
  { id: 'llm-researchers', name: 'AI & LLM Researchers', emoji: '🤖', color: '#8B5CF6', weight: 12 },
  { id: 'open-source-devs', name: 'Open Source Engineers', emoji: '💻', color: '#3B82F6', weight: 11 },
  { id: 'vc-investors', name: 'Tech Founders & VCs', emoji: '🚀', color: '#EF4444', weight: 9 },
  { id: 'cloud-devops', name: 'Cloud Infrastructure', emoji: '☁️', color: '#06B6D4', weight: 10 },
  { id: 'data-scientists', name: 'Data Science & Analytics', emoji: '📊', color: '#84CC16', weight: 10 },
  { id: 'cybersecurity', name: 'Cybersecurity Pros', emoji: '🛡️', color: '#EA580C', weight: 9 },
  { id: 'product-designers', name: 'UX & Product Designers', emoji: '🎨', color: '#EAB308', weight: 9 },
];

export const TECH_PRESET = generateClusterDataset(
  'Tech & AI Innovators Ecosystem',
  'Interconnected clusters of AI engineers, founders, cloud experts and open source maintainers.',
  TECH_AI_SEGMENTS,
  40
);

// 3. FASHION & LIFESTYLE PRESET
export const FASHION_SEGMENTS: Segment[] = [
  { id: 'high-fashion', name: 'Luxury & Haute Couture', emoji: '✨', color: '#EC4899', weight: 11 },
  { id: 'streetwear', name: 'Urban Streetwear', emoji: '👟', color: '#8B5CF6', weight: 12 },
  { id: 'sustainable', name: 'Eco & Sustainable Style', emoji: '🌿', color: '#10B981', weight: 10 },
  { id: 'beauty-influencers', name: 'Beauty & Skincare', emoji: '💄', color: '#F43F5E', weight: 11 },
  { id: 'vintage-thrifting', name: 'Vintage & Thrifting', emoji: '🧥', color: '#F59E0B', weight: 9 },
  { id: 'fitness-wear', name: 'Athleisure & Fitness', emoji: '🧘‍♀️', color: '#06B6D4', weight: 9 },
];

export const FASHION_PRESET = generateClusterDataset(
  'Fashion & Lifestyle Audience Segments',
  'Community mapping across luxury, streetwear, eco fashion and beauty creators.',
  FASHION_SEGMENTS,
  42
);

export const PRESET_LIST = [
  { id: 'gaming', name: '🎮 Gaming & Esports (Audiense Image Match)', data: GAMING_PRESET },
  { id: 'tech', name: '🤖 Tech & AI Innovators', data: TECH_PRESET },
  { id: 'fashion', name: '✨ Fashion & Lifestyle', data: FASHION_PRESET },
];
