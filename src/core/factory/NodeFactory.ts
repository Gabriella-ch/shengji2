import { BaseNode } from '@/nodes/BaseNode';
import { WorkflowNoteNode } from '@/nodes/common/WorkflowNoteNode';
import { FileUploadNode } from '@/nodes/invoice/InvoiceNodes';
import { ExcelLoaderNode } from '@/nodes/data/DataNodes';
import { nodeRegistry } from '@/core/registry/NodeRegistry';

/**
 * 节点工厂 - 根据节点类型创建正确的节点实例
 * 确保自定义节点类（如 WorkflowNoteNode）的构造函数和 draw 方法被正确调用
 */
export class NodeFactory {
  private static nodeClassMap: Map<string, new (type: string) => BaseNode> = new Map();
  
  /**
   * 注册节点类
   */
  static registerNodeClass(type: string, nodeClass: new (type: string) => BaseNode) {
    this.nodeClassMap.set(type, nodeClass);
  }
  
  /**
   * 创建节点实例
   */
  static createNode(type: string): BaseNode {
    const NodeClass = this.nodeClassMap.get(type);
    if (NodeClass) {
      const node = new NodeClass(type);
      console.log(`[NodeFactory] Created custom node: ${type}, class: ${NodeClass.name}, size: ${node.size.width}x${node.size.height}`);
      return node;
    }
    // 默认使用 BaseNode
    const node = new BaseNode(type);
    console.log(`[NodeFactory] Created default node: ${type}`);
    return node;
  }
  
  /**
   * 初始化节点类映射
   */
  static initialize() {
    // 注册自定义节点类
    this.registerNodeClass('WorkflowNote', WorkflowNoteNode);
    this.registerNodeClass('FileUpload', FileUploadNode);
    this.registerNodeClass('ExcelLoader', ExcelLoaderNode);
    
    // 可以继续注册其他自定义节点类
  }
}

// 自动初始化
NodeFactory.initialize();

