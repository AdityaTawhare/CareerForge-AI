import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  Node,
  Edge,
  Position,
  Handle,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useState, useCallback, useMemo } from 'react';
import styles from './KnowledgeGraph.module.css';

// ─── Custom Node Types ────────────────────────────────────────────────────────

function CompanyNode({ data }: { data: any }) {
  return (
    <div className={`${styles.node} ${styles.nodeCompany}`}>
      <Handle type="source" position={Position.Bottom} />
      🏢 {data.label}
    </div>
  );
}

function RoundNode({ data }: { data: any }) {
  const emoji: Record<string, string> = {
    aptitude: '🧮', coding: '💻', technical: '🔧',
    system_design: '🏗', hr: '🤝', group_discussion: '👥', other: '📋',
  };
  return (
    <div className={`${styles.node} ${styles.nodeRound}`}>
      <Handle type="target" position={Position.Top} />
      <Handle type="source" position={Position.Bottom} />
      {emoji[data.roundType] || '📋'} {data.label}
    </div>
  );
}

function TopicNode({ data }: { data: any }) {
  return (
    <div className={`${styles.node} ${data.covered ? styles.nodeTopicCovered : styles.nodeTopicMissing}`}>
      <Handle type="target" position={Position.Top} />
      {data.covered ? '✅' : '❌'} {data.label}
    </div>
  );
}

function SkillNode({ data }: { data: any }) {
  return (
    <div className={`${styles.node} ${styles.nodeSkill}`}>
      <Handle type="source" position={Position.Right} />
      🛠 {data.label}
    </div>
  );
}

function JdSkillNode({ data }: { data: any }) {
  return (
    <div className={`${styles.node} ${data.covered ? styles.nodeJdCovered : styles.nodeJdMissing}`}>
      <Handle type="target" position={Position.Left} />
      {data.covered ? '✅' : '🔴'} {data.label}
    </div>
  );
}

const NODE_TYPES = {
  company:   CompanyNode,
  round:     RoundNode,
  topic:     TopicNode,
  skill:     SkillNode,
  jd_skill:  JdSkillNode,
};

// ─── Layout helper: auto-position nodes in layers ────────────────────────────

function layoutNodes(rawNodes: any[]): Node[] {
  const byType: Record<string, any[]> = {};
  for (const n of rawNodes) {
    const t = n.data?.type || n.type || 'topic';
    byType[t] = byType[t] || [];
    byType[t].push(n);
  }

  const TYPE_Y: Record<string, number> = {
    company:  0,
    round:    160,
    topic:    320,
    skill:    480,
    jd_skill: 480,
  };

  const positioned: Node[] = [];
  for (const [type, nodes] of Object.entries(byType)) {
    const y   = TYPE_Y[type] ?? 400;
    const gap = 180;
    const offsetX = -(nodes.length - 1) * gap / 2;
    nodes.forEach((n, i) => {
      positioned.push({
        id:       n.id,
        type:     n.type || 'topic',
        position: { x: offsetX + i * gap, y },
        data:     n.data || { label: n.label },
      });
    });
  }
  return positioned;
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface GraphData {
  nodes: any[];
  edges: any[];
}

interface Props {
  graphData: GraphData;
  height?: number;
}

export default function KnowledgeGraph({ graphData, height = 460 }: Props) {
  const [selected, setSelected] = useState<string | null>(null);

  const nodes = useMemo(() => layoutNodes(graphData.nodes || []), [graphData.nodes]);

  const edges: Edge[] = useMemo(() =>
    (graphData.edges || []).map((e: any) => ({
      id:        e.id,
      source:    e.source,
      target:    e.target,
      label:     e.label || '',
      animated:  e.label === 'has_round',
      style:     { stroke: 'rgba(255,255,255,0.15)', strokeWidth: 1.5 },
      labelStyle: { fill: 'rgba(255,255,255,0.35)', fontSize: 10 },
    })),
  [graphData.edges]);

  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelected(node.id === selected ? null : node.id);
  }, [selected]);

  if (!graphData?.nodes?.length) {
    return (
      <div className={styles.empty}>
        <span>🕸 Knowledge graph will appear after running Gap Analysis</span>
      </div>
    );
  }

  return (
    <div style={{ height, width: '100%', borderRadius: 12, overflow: 'hidden', border: '1px solid var(--color-border)' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        onNodeClick={onNodeClick}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        proOptions={{ hideAttribution: true }}
      >
        <Background color="rgba(255,255,255,0.04)" gap={20} />
        <Controls showInteractive={false} style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }} />
        <MiniMap
          nodeColor={(n) => {
            if (n.type === 'company')  return '#6366f1';
            if (n.type === 'round')    return '#3b82f6';
            if (n.type === 'topic')    return (n.data?.covered ? '#10b981' : '#ef4444');
            return '#6b7280';
          }}
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
        />
      </ReactFlow>

      {/* Legend */}
      <div className={styles.legend}>
        <span className={styles.legendItem}><span style={{ color: '#6366f1' }}>■</span> Company</span>
        <span className={styles.legendItem}><span style={{ color: '#3b82f6' }}>■</span> Round</span>
        <span className={styles.legendItem}><span style={{ color: '#10b981' }}>■</span> Covered Topic</span>
        <span className={styles.legendItem}><span style={{ color: '#ef4444' }}>■</span> Gap Topic</span>
      </div>
    </div>
  );
}
