import { BaseNode } from '@/nodes/BaseNode';
import { nodeRegistry } from '@/core/registry/NodeRegistry';

export class ExampleNode extends BaseNode {
  constructor() {
    super('ExampleNode');
  }
}

nodeRegistry.registerNode({
  type: 'ExampleNode',
  title: '示例节点',
  category: '通用',
  inputs: [
    { name: '输入 A', type: 'String' },
    { name: '输入 B', type: 'Number' }
  ],
  outputs: [
    { name: '输出 X', type: 'String' },
    { name: '输出 Y', type: 'Boolean' }
  ]
});
