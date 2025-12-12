import { Graph, Link } from '@/types/graph';
import { BaseNode } from '@/nodes/BaseNode';

// 定义 Store 中的状态接口
interface GraphState {
  graph: Graph;
  selectedNodeId: string | null;
  transform: { x: number; y: number; scale: number };
  currentProjectId: string | null; // 当前打开的项目 ID
  lastRunId: string | null;        // 最后一次执行的 Run ID
}

import { defineStore } from 'pinia';

export const useGraphStore = defineStore('graph', {
  state: (): GraphState => ({
    graph: {
      nodes: [],
      links: [],
      // nextLinkId 这种计数器通常在 graph 内部维护
      version: 0.1
    },
    selectedNodeId: null,
    transform: { x: 0, y: 0, scale: 1 },
    currentProjectId: null,
    lastRunId: null
  }),

  getters: {
    selectedNode: (state) => state.graph.nodes.find(n => n.id === state.selectedNodeId) as unknown as BaseNode | undefined
  },

  actions: {
    // === 项目/运行上下文 ===
    setProjectContext(projectId: string | null) {
      this.currentProjectId = projectId;
    },

    setRunContext(runId: string | null) {
      this.lastRunId = runId;
    },
    // === 节点操作 ===
    addNode(node: BaseNode) {
      this.graph.nodes.push(node);
    },

    removeNode(nodeId: string) {
      // 1. 删除与该节点相关的所有连线
      this.graph.links = this.graph.links.filter(
        l => l.sourceNodeId !== nodeId && l.targetNodeId !== nodeId
      );
      
      // 2. 删除节点
      this.graph.nodes = this.graph.nodes.filter(n => n.id !== nodeId);

      if (this.selectedNodeId === nodeId) {
        this.selectedNodeId = null;
      }
    },

    selectNode(nodeId: string | null) {
      this.selectedNodeId = nodeId;
    },

    // === 连线操作 (参考 ComfyUI/LiteGraph) ===
    addLink(sourceNodeId: string, sourceSlot: number, targetNodeId: string, targetSlot: number, id?: string) {
      // 1. 检查是否存在重复连线
      const exists = this.graph.links.some(l => 
        l.sourceNodeId === sourceNodeId && l.sourceSlot === sourceSlot &&
        l.targetNodeId === targetNodeId && l.targetSlot === targetSlot
      );
      if (exists) return;

      // 2. 检查输入端口是否只允许单连接 (ComfyUI 中通常输入只能连一个，输出可以连多个)
      // 如果目标输入已经有连线，先断开旧的
      this.graph.links = this.graph.links.filter(l => 
        !(l.targetNodeId === targetNodeId && l.targetSlot === targetSlot)
      );

      // 3. 创建新连线
      // 查找数据类型 (用于校验，暂时跳过类型检查，信任前端交互逻辑)
      const sourceNode = this.graph.nodes.find(n => n.id === sourceNodeId);
      const targetNode = this.graph.nodes.find(n => n.id === targetNodeId);
      
      if (!sourceNode || !targetNode) return;
      
      // 简单的类型生成 (实际应从 Output 定义获取)
      const linkType = 'default'; 

      const newLink: Link = {
        id: id || crypto.randomUUID(), // 生成唯一 ID 或使用传入的 ID
        sourceNodeId,
        sourceSlot,
        targetNodeId,
        targetSlot,
        type: linkType
      };

      this.graph.links.push(newLink);
      console.log('Link added:', newLink);
    },

    removeLink(linkId: string) {
      this.graph.links = this.graph.links.filter(l => l.id !== linkId);
    },

    // === 视口操作 ===
    updateTransform(x: number, y: number, scale: number) {
      this.transform = { x, y, scale };
    }
  }
});
