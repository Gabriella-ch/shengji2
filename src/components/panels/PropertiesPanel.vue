<script setup lang="ts">
import { useGraphStore } from '@/store/useGraphStore';
import { computed } from 'vue';
import { nodeRegistry } from '@/core/registry/NodeRegistry';

const store = useGraphStore();
const node = computed(() => store.selectedNode);

const nodeDefinition = computed(() => {
  if (node.value) {
    return nodeRegistry.getNodeDefinition(node.value.type);
  }
  return null;
});

function handleFileChange(event: Event, key: string) {
  const target = event.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    // 存储真实 File 对象以便 Runtime 使用
    // 注意：持久化时需要特殊处理，但目前内存运行是可行的
    if (node.value) {
      node.value.data[key] = target.files[0];
    }
  }
}

function getFileName(value: any): string {
  if (value instanceof File) {
    return value.name;
  }
  return String(value);
}
</script>

<template>
  <div class="properties-panel" v-if="node">
    <div class="header">
      <h3>属性配置</h3>
      <span class="node-id">ID: {{ node.id.slice(0, 8) }}...</span>
    </div>

    <div class="content">
      <!-- 通用属性 -->
      <div class="form-group">
        <label>节点类型</label>
        <input type="text" :value="node.type" disabled />
      </div>

      <div class="form-group">
        <label>位置 (X, Y)</label>
        <div class="row">
          <input type="number" v-model="node.position.x" disabled />
          <input type="number" v-model="node.position.y" disabled />
        </div>
      </div>

      <hr />

      <!-- 动态属性渲染 -->
      <div v-if="nodeDefinition?.properties">
        <div 
          v-for="prop in nodeDefinition.properties" 
          :key="prop.name" 
          class="form-group"
        >
          <label>{{ prop.label }}</label>
          
          <!-- String / Number Input -->
          <input 
            v-if="prop.type === 'string' || prop.type === 'number'"
            :type="prop.type === 'string' ? 'text' : 'number'"
            v-model="node.data[prop.name]"
            :placeholder="prop.placeholder"
          />

          <!-- Boolean Checkbox -->
          <div v-else-if="prop.type === 'boolean'" class="checkbox-wrapper">
             <input type="checkbox" v-model="node.data[prop.name]" />
             <span>启用</span>
          </div>

          <!-- Select Dropdown -->
          <select 
            v-else-if="prop.type === 'select'"
            v-model="node.data[prop.name]"
          >
            <option v-for="opt in prop.options" :key="opt" :value="opt">
              {{ opt }}
            </option>
          </select>

          <!-- File Input -->
          <div v-else-if="prop.type === 'file'">
            <input type="file" @change="(e) => handleFileChange(e, prop.name)" />
            <div class="file-info" v-if="node.data[prop.name]">
              已选: {{ getFileName(node.data[prop.name]) }}
            </div>
          </div>

          <!-- Code Input (Textarea) -->
          <textarea 
            v-else-if="prop.type === 'code'"
            v-model="node.data[prop.name]"
            :placeholder="prop.placeholder"
            rows="5"
            class="code-input"
          ></textarea>
        
        </div>
      </div>
      
      <div v-else class="no-properties">
        <p>此节点无配置项</p>
      </div>

    </div>
  </div>
  <div class="properties-panel empty" v-else>
    <p>请选择一个节点以查看属性</p>
  </div>
</template>

<style scoped lang="scss">
.properties-panel {
  width: 300px;
  background-color: #252525;
  border-left: 1px solid #333;
  color: #eee;
  display: flex;
  flex-direction: column;

  &.empty {
    align-items: center;
    justify-content: center;
    color: #666;
  }

  .header {
    padding: 16px;
    border-bottom: 1px solid #333;
    display: flex;
    justify-content: space-between;
    align-items: center;

    h3 {
      margin: 0;
      font-size: 16px;
    }
    .node-id {
      font-size: 12px;
      color: #666;
    }
  }

  .content {
    padding: 16px;
    flex: 1;
    overflow-y: auto;

    .form-group {
      margin-bottom: 16px;

      label {
        display: block;
        margin-bottom: 8px;
        font-size: 12px;
        color: #aaa;
      }

      input[type="text"],
      input[type="number"],
      select {
        width: 100%;
        background: #1e1e1e;
        border: 1px solid #444;
        color: #eee;
        padding: 6px;
        border-radius: 4px;
        
        &:focus {
          border-color: #3498db;
          outline: none;
        }
      }

      .row {
        display: flex;
        gap: 8px;
      }
      
      .checkbox-wrapper {
        display: flex;
        align-items: center;
        gap: 8px;
        input {
          width: auto;
        }
      }

      .file-info {
        font-size: 11px;
        color: #888;
        margin-top: 4px;
        word-break: break-all;
      }
      
      .code-input {
        width: 100%;
        background: #1e1e1e;
        border: 1px solid #444;
        color: #a9b7c6;
        padding: 6px;
        border-radius: 4px;
        font-family: 'Consolas', 'Monaco', monospace;
        font-size: 12px;
        resize: vertical;
        
        &:focus {
          border-color: #3498db;
          outline: none;
        }
      }
    }

    hr {
      border: none;
      border-top: 1px solid #333;
      margin: 16px 0;
    }
    
    .no-properties {
      color: #666;
      font-size: 12px;
      text-align: center;
      padding-top: 20px;
    }
  }
}
</style>
