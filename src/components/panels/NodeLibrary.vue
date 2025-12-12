<script setup lang="ts">
import { computed, ref } from 'vue';
import { nodeRegistry, NodeDefinition } from '@/core/registry/NodeRegistry';

// 定义拖拽数据类型
export interface DraggedNodeData {
  type: string;
  label: string;
}

const emit = defineEmits<{
  (e: 'drag-start', data: DraggedNodeData): void;
}>();

// 从注册表中获取所有节点定义
const nodeDefinitions = ref<NodeDefinition[]>(nodeRegistry.getAllDefinitions());

const refresh = () => {
  nodeDefinitions.value = nodeRegistry.getAllDefinitions();
};

defineExpose({ refresh });

// 按分类分组
const categorizedNodes = computed(() => {
  const groups: Record<string, NodeDefinition[]> = {};
  nodeDefinitions.value.forEach((def: NodeDefinition) => {
    const category = def.category || '未分类';
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(def);
  });
  return groups;
});

function handleDragStart(event: DragEvent, node: NodeDefinition) {
  if (event.dataTransfer) {
    // 设置拖拽数据，方便 drop 时获取
    const data: DraggedNodeData = {
      type: node.type,
      label: node.title
    };
    event.dataTransfer.setData('application/json', JSON.stringify(data));
    event.dataTransfer.effectAllowed = 'copy';
    
    emit('drag-start', data);
  }
}
</script>

<template>
  <div class="node-library">
    <div class="header">节点库</div>
    <div class="node-list">
      <div v-for="(nodes, category) in categorizedNodes" :key="category" class="category-group">
        <div class="category-title">{{ category }}</div>
        <div 
          v-for="node in nodes" 
          :key="node.type" 
          class="node-item" 
          draggable="true"
          @dragstart="handleDragStart($event, node)"
        >
          <div class="node-icon">📄</div>
          <span class="node-label">{{ node.title }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.node-library {
  width: 220px;
  background-color: #252525;
  border-right: 1px solid #333;
  display: flex;
  flex-direction: column;
  color: #eee;
  user-select: none;

  .header {
    padding: 12px 16px;
    font-weight: bold;
    background-color: #2a2a2a;
    border-bottom: 1px solid #333;
    font-size: 14px;
    letter-spacing: 0.5px;
  }

  .node-list {
    flex: 1;
    padding: 10px;
    overflow-y: auto;

    &::-webkit-scrollbar {
      width: 6px;
    }
    &::-webkit-scrollbar-thumb {
      background: #444;
      border-radius: 3px;
    }

    .category-group {
      margin-bottom: 16px;

      .category-title {
        font-size: 12px;
        color: #888;
        margin-bottom: 6px;
        padding-left: 4px;
        text-transform: uppercase;
      }
    }

    .node-item {
      display: flex;
      align-items: center;
      padding: 8px 12px;
      background-color: #333;
      margin-bottom: 6px;
      border-radius: 4px;
      cursor: grab;
      border: 1px solid #444;
      transition: all 0.2s;

      &:hover {
        background-color: #3a3a3a;
        border-color: #666;
        transform: translateY(-1px);
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
      }

      &:active {
        cursor: grabbing;
      }

      .node-icon {
        margin-right: 10px;
        font-size: 16px;
        opacity: 0.8;
      }

      .node-label {
        font-size: 13px;
        color: #ddd;
      }
    }
  }
}
</style>
