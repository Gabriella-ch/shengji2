import { BaseNode } from '@/nodes/BaseNode';
import { nodeRegistry } from '@/core/registry/NodeRegistry';

// 1. 审计启动节点
export class AuditStartNode extends BaseNode {
  constructor() {
    super('AuditStart');
  }
}
nodeRegistry.registerNode({
  type: 'AuditStart',
  title: '审计启动',
  category: '审计流程',
  inputs: [
    { name: '审计通知书', type: 'Document' }
  ],
  outputs: [
    { name: '审计计划', type: 'Plan' },
    { name: '资料需求清单', type: 'List' }
  ]
});

// 2. 数据采集节点
export class DataCollectionNode extends BaseNode {
  constructor() {
    super('DataCollection');
  }
}
nodeRegistry.registerNode({
  type: 'DataCollection',
  title: '数据采集',
  category: '审计流程',
  inputs: [
    { name: '资料需求清单', type: 'List' }
  ],
  outputs: [
    { name: '财务数据(3年)', type: 'Data' },
    { name: '工程档案', type: 'Document' },
    { name: '合同文件', type: 'Document' }
  ]
});

// 3. 风险评估节点
export class AuditRiskAssessmentNode extends BaseNode {
  constructor() {
    super('AuditRiskAssessment');
  }
}
nodeRegistry.registerNode({
  type: 'AuditRiskAssessment',
  title: '风险评估',
  category: '审计分析',
  inputs: [
    { name: '财务数据', type: 'Data' },
    { name: '工程档案', type: 'Document' }
  ],
  outputs: [
    { name: '高风险领域清单', type: 'List' },
    { name: '重点审计对象', type: 'Object' }
  ]
});

// 4. 合规性审查 (招投标/合同)
export class ComplianceCheckNode extends BaseNode {
  constructor() {
    super('ComplianceCheck');
  }
}
nodeRegistry.registerNode({
  type: 'ComplianceCheck',
  title: '合规性审查',
  category: '审计分析',
  inputs: [
    { name: '合同文件', type: 'Document' },
    { name: '重点审计对象', type: 'Object' }
  ],
  outputs: [
    { name: '违规事项记录', type: 'Record' },
    { name: '利益输送线索', type: 'Clue' }
  ]
});

// 5. 实地盘点节点
export class FieldCheckNode extends BaseNode {
  constructor() {
    super('FieldCheck');
  }
}
nodeRegistry.registerNode({
  type: 'FieldCheck',
  title: '实地盘点',
  category: '审计执行',
  inputs: [
    { name: '固定资产账册', type: 'Data' },
    { name: '高风险领域清单', type: 'List' }
  ],
  outputs: [
    { name: '盘点差异报告', type: 'Report' },
    { name: '闲置资产清单', type: 'List' }
  ]
});

// 6. 审计报告生成
export class ReportGenerationNode extends BaseNode {
  constructor() {
    super('ReportGeneration');
  }
}
nodeRegistry.registerNode({
  type: 'ReportGeneration',
  title: '报告生成',
  category: '审计输出',
  inputs: [
    { name: '违规事项记录', type: 'Record' },
    { name: '盘点差异报告', type: 'Report' },
    { name: '利益输送线索', type: 'Clue' }
  ],
  outputs: [
    { name: '正式审计报告', type: 'Document' },
    { name: '整改建议书', type: 'Document' }
  ]
});

// 7. 整改跟踪
export class RectificationTrackNode extends BaseNode {
  constructor() {
    super('RectificationTrack');
  }
}
nodeRegistry.registerNode({
  type: 'RectificationTrack',
  title: '整改跟踪',
  category: '后续管理',
  inputs: [
    { name: '整改建议书', type: 'Document' },
    { name: '整改反馈', type: 'Document' }
  ],
  outputs: [
    { name: '复查结论', type: 'Result' },
    { name: '结项报告', type: 'Document' }
  ]
});
