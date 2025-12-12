<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { CanvasEngine } from '@/engine/CanvasEngine';
import { useGraphStore } from '@/store/useGraphStore';
import PropertiesPanel from '@/components/panels/PropertiesPanel.vue';
import ContextMenu from '@/components/common/ContextMenu.vue';
import NodeLibrary, { DraggedNodeData } from '@/components/panels/NodeLibrary.vue';
import DataPanel from '@/components/DataPanel.vue';

// 引入已注册的审计节点
import '@/nodes/audit/TestAuditNode';
import '@/nodes/common/ExampleNode';
import '@/nodes/audit/BusinessNodes'; // 引入业务流程节点
import '@/nodes/invoice/InvoiceNodes'; // 引入票据处理节点
import { BaseNode } from '@/nodes/BaseNode';
import { comfyApi } from '@/api/comfyApi';
import { nodeRegistry } from '@/core/registry/NodeRegistry';

const canvasRef = ref<HTMLCanvasElement | null>(null);
const libraryRef = ref<InstanceType<typeof NodeLibrary> | null>(null);
let engine: CanvasEngine | null = null;
const store = useGraphStore();

// 右键菜单状态
const contextMenu = ref({
  visible: false,
  position: { x: 0, y: 0 },
  worldPos: { x: 0, y: 0 }
});

// 数据预览面板状态
const dataPanelVisible = ref(false);
const dataPanelProps = ref({
  promptId: undefined as string | undefined,
  nodeId: undefined as string | undefined,
  outputIndex: 0,
  projectId: undefined as string | undefined,
  runId: undefined as string | undefined
});

const loadBackendNodes = async () => {
  try {
    const info = await comfyApi.getObjectInfo();
    if (import.meta.env.DEV) {
      console.log('[NodeEditor] Loaded backend nodes:', Object.keys(info).length);
    }
    
    for (const [_, meta] of Object.entries(info)) {
      // 转换 ComfyUI metadata 为前端 NodeDefinition
      // ComfyUI: inputs: { required: { name: [TYPE, opts] } }
      // Frontend: inputs: [{ name, type }]
      
      const inputs: { name: string; type: string }[] = [];
      if (meta.input && meta.input.required) {
        for (const [pName, pConfig] of Object.entries(meta.input.required)) {
           // pConfig[0] is type string like "FLOAT", "STRING"
           inputs.push({ name: pName, type: (pConfig as any)[0] });
        }
      }

      const outputs: { name: string; type: string }[] = [];
      if (meta.output && meta.output_name) {
        meta.output.forEach((type, idx) => {
          outputs.push({ name: meta.output_name[idx], type });
        });
      }

      nodeRegistry.registerNode({
        type: meta.name,
        title: meta.display_name,
        category: meta.category,
        inputs,
        outputs
      });
    }

    // 刷新左侧列表
    if (libraryRef.value) {
      libraryRef.value.refresh();
    }
  } catch (e) {
    console.warn('Backend seems offline, skipping remote nodes load.', e);
  }
};

onMounted(async () => {
  // 尝试加载后端节点
  await loadBackendNodes();

  if (canvasRef.value) {
    engine = new CanvasEngine(canvasRef.value);
    
    engine.onNodeSelected = (nodeId) => {
      store.selectNode(nodeId);
      contextMenu.value.visible = false;
    };

    engine.onConnectionCreated = (sourceId, sourceSlot, targetId, targetSlot, linkId) => {
      if (import.meta.env.DEV) {
        console.log('Connection Created:', sourceId, sourceSlot, '->', targetId, targetSlot, linkId);
      }
      store.addLink(sourceId, sourceSlot, targetId, targetSlot, linkId);
      // 强制重绘以立即显示连线
      engine!.forceRender();
    };
    
    // 新增：处理连线断开回调
    engine.onLinkRemoved = (linkId) => {
      if (import.meta.env.DEV) console.log('Link Removed:', linkId);
      store.removeLink(linkId);
      engine!.forceRender();
    };

    engine.onNodeDeleted = (nodeId) => {
      if (import.meta.env.DEV) console.log('Node Deleted:', nodeId);
      store.removeNode(nodeId);
      engine!.forceRender();
    };

    engine.onContextMenu = (x, y) => {
      contextMenu.value = {
        visible: true,
        position: { x, y },
        worldPos: {
          x: (x - canvasRef.value!.getBoundingClientRect().left - engine!.getViewport().x) / engine!.getViewport().scale,
          y: (y - canvasRef.value!.getBoundingClientRect().top - engine!.getViewport().y) / engine!.getViewport().scale
        }
      };
    };

    if (store.graph.nodes.length === 0) {
      // 构建 "票据智能审计" 工作流
      const n1 = new BaseNode('FileUpload'); n1.position = { x: 50, y: 150 };
      const n2 = new BaseNode('PreprocessDocs'); n2.position = { x: 250, y: 150 };
      const n3 = new BaseNode('OCR_TextRecognize'); n3.position = { x: 450, y: 150 };
      const n4 = new BaseNode('DocumentParser'); n4.position = { x: 650, y: 150 };
      const n5 = new BaseNode('RuleSetLoader'); n5.position = { x: 650, y: 300 };
      const n6 = new BaseNode('Validation'); n6.position = { x: 900, y: 150 };
      const n7 = new BaseNode('ManualReview'); n7.position = { x: 900, y: 350 };
      const n8 = new BaseNode('ExportResults'); n8.position = { x: 1150, y: 200 };

      store.addNode(n1); store.addNode(n2); store.addNode(n3); store.addNode(n4);
      store.addNode(n5); store.addNode(n6); store.addNode(n7); store.addNode(n8);

      // 预设连线
      store.addLink(n1.id, 0, n2.id, 0); // File -> Preprocess
      store.addLink(n2.id, 0, n3.id, 0); // Preprocess -> OCR
      store.addLink(n3.id, 0, n4.id, 0); // OCR -> Parser
      // Parser 还需要 raw docs? 暂时只连 OCR 结果
      // store.addLink(n2.id, 0, n4.id, 1); 

      store.addLink(n4.id, 0, n6.id, 0); // Parser -> Validation (Vouchers)
      store.addLink(n5.id, 0, n6.id, 1); // RuleSet -> Validation (Rules)
      
      store.addLink(n6.id, 1, n7.id, 0); // Invalid -> ManualReview
      
      store.addLink(n6.id, 0, n8.id, 0); // Valid -> Export
      store.addLink(n7.id, 0, n8.id, 2); // Reviewed -> Export
    }

    engine.loadGraph(store.graph);
    
    // 挂载到 window 以便调试
    (window as any).engine = engine;
    
    console.log('Canvas Engine Initialized');
  }
});

const isRunning = ref(false);

// 打开数据预览面板
function showDataPreview(nodeId: string, promptId?: string, outputIndex: number = 0) {
  // 优先使用传入的 promptId (如果是临时运行)
  // 否则尝试使用 Store 中的运行上下文 (如果是项目运行)
  const effectiveRunId = promptId || store.lastRunId || undefined;
  const effectiveProjectId = store.currentProjectId || undefined;

  dataPanelProps.value = {
    promptId: !effectiveProjectId ? effectiveRunId : undefined, // 临时模式使用 promptId
    nodeId,
    outputIndex,
    projectId: effectiveProjectId,
    runId: effectiveProjectId ? effectiveRunId : undefined // 项目模式使用 runId
  };
  dataPanelVisible.value = true;
}

// 暴露给 window 以便 CanvasEngine 调用
(window as any).showDataPreview = showDataPreview;

async function handleRunAudit() {
  if (engine && !isRunning.value) {
    try {
      isRunning.value = true;
      console.log('Starting audit execution (Hybrid/Remote)...');
      // Phase 2: Switch to remote execution by default
      const runId = await engine.runGraph(); 
      
      // 更新 Store 状态
      store.setRunContext(runId);
      
      alert('审计流程任务已提交！请观察节点状态变化。');
    } catch (e) {
      console.error(e);
      alert('执行失败: ' + e);
    } finally {
      isRunning.value = false;
    }
  }
}

// 1. 保存工作流 (保存到 LocalStorage)
function handleSaveWorkflow() {
  if (!engine) return;
  const json = engine.exportWorkflowJSON();
  localStorage.setItem('saved_audit_workflow', json);
  alert('工作流已保存到浏览器缓存 (LocalStorage)！');
}

// 2. 导出工作流 (下载 JSON 文件)
function handleExportWorkflowJSON() {
  if (!engine) return;
  const json = engine.exportWorkflowJSON();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `audit_workflow_${Date.now()}.json`;
  a.click();
  
  URL.revokeObjectURL(url);
}

// 3. 导出底稿 (业务结果导出)
function handleExportAudit() {
  alert('功能开发中：导出审计底稿 (Excel/PDF) - 即将上线');
}

function handleAddNode(type: string) {
  const newNode = new BaseNode(type);
  newNode.position = { ...contextMenu.value.worldPos };
  store.addNode(newNode);
  
  // 协同：广播添加节点事件
  comfyApi.sendWSMessage({
    type: "GRAPH_NODE_ADD",
    id: newNode.id,
    nodeType: newNode.type,
    x: newNode.position.x,
    y: newNode.position.y
  });

  contextMenu.value.visible = false;
}

function handleCloseMenu() {
  contextMenu.value.visible = false;
}

function handleDrop(event: DragEvent) {
  event.preventDefault();
  if (!engine || !canvasRef.value) return;

  const rect = canvasRef.value.getBoundingClientRect();
  const mouseX = event.clientX - rect.left;
  const mouseY = event.clientY - rect.top;

  // 1. 检查是否拖入文件并放置在 FileUpload 节点上
  if (event.dataTransfer?.files?.length) {
    const targetNode = engine.getNodeAtScreenPos(mouseX, mouseY);
    if (targetNode && targetNode.type === 'FileUpload') {
      const file = event.dataTransfer.files[0];
      targetNode.data['file'] = file;
      // 触发重绘以更新节点外观
      engine.forceRender();
      console.log(`[NodeEditor] Dropped file '${file.name}' onto node ${targetNode.id}`);
      return;
    }
  }

  // 2. 检查是否从节点库拖入新节点
  const json = event.dataTransfer?.getData('application/json');
  if (json) {
    const data = JSON.parse(json) as DraggedNodeData;
    const viewport = engine.getViewport();
    
    const x = (mouseX - viewport.x) / viewport.scale;
    const y = (mouseY - viewport.y) / viewport.scale;

    const newNode = new BaseNode(data.type);
    newNode.position = { x, y };
    store.addNode(newNode);

    // 协同：广播添加节点事件
    comfyApi.sendWSMessage({
      type: "GRAPH_NODE_ADD",
      id: newNode.id,
      nodeType: newNode.type,
      x: newNode.position.x,
      y: newNode.position.y
    });
  }
}

function handleDragOver(event: DragEvent) {
  event.preventDefault();
}
</script>

<template>
  <div class="node-editor-container">
    <div class="toolbar">
      <span>审计数智析 v2 - 工作流编辑器</span>
      <div class="actions">
        <button @click="handleRunAudit" :disabled="isRunning" :class="{ disabled: isRunning }">
          {{ isRunning ? '执行中...' : '运行审计' }}
        </button>
        <button @click="handleSaveWorkflow" title="暂存到浏览器缓存">保存工作流</button>
        <button @click="handleExportWorkflowJSON" title="导出为 JSON 文件">导出工作流</button>
        <button @click="handleExportAudit" title="导出业务底稿">导出底稿</button>
      </div>
    </div>
    
    <div class="main-content">
      <!-- 左侧节点库 -->
      <NodeLibrary ref="libraryRef" @drag-start="() => {}" />

      <div 
        class="canvas-wrapper"
        @drop="handleDrop"
        @dragover="handleDragOver"
      >
        <canvas ref="canvasRef"></canvas>
        
        <!-- 右键菜单 -->
        <ContextMenu 
          :visible="contextMenu.visible"
          :position="contextMenu.position"
          @close="handleCloseMenu"
          @add-node="handleAddNode"
        />
      </div>
      
      <!-- 右侧属性面板 -->
      <PropertiesPanel />
    </div>
    
    <!-- 数据预览面板 (底部) -->
    <DataPanel 
      v-if="dataPanelVisible"
      :prompt-id="dataPanelProps.promptId"
      :node-id="dataPanelProps.nodeId"
      :output-index="dataPanelProps.outputIndex"
      :project-id="dataPanelProps.projectId"
      :run-id="dataPanelProps.runId"
      @close="dataPanelVisible = false"
    />
  </div>
</template>

<style scoped lang="scss">
.node-editor-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #1e1e1e;
  overflow: hidden;

  .toolbar {
    height: 48px;
    background-color: #2a2a2a;
    border-bottom: 1px solid #111;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 16px;
    color: #eee;
    font-size: 14px;
    font-weight: 500;
    flex-shrink: 0;

    .actions {
      display: flex;
      gap: 12px;
      
      button {
        padding: 6px 16px;
        background: #3498db;
        border: none;
        color: #fff;
        cursor: pointer;
        border-radius: 4px;
        font-size: 12px;
        transition: background 0.2s;
        
        &:hover {
          background: #2980b9;
        }
      }
    }
  }

  .main-content {
    flex: 1;
    display: flex;
    overflow: hidden;
    position: relative;

    .canvas-wrapper {
      flex: 1;
      position: relative;
      background: #111; 
      overflow: hidden;
      
      canvas {
        width: 100%;
        height: 100%;
        display: block;
        outline: none;
        position: absolute;
        top: 0;
        left: 0;
      }
    }
  }
}
</style>
