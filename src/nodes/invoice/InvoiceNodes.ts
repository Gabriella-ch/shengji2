import { BaseNode } from '@/nodes/BaseNode';
import { nodeRegistry } from '@/core/registry/NodeRegistry';

// 1. FileUpload 节点
export class FileUploadNode extends BaseNode {
  constructor() {
    super('FileUpload');
    // FileUpload 节点稍微大一点，方便展示
    this.size = { width: 180, height: 100 };
    this.autoResize = false; // 禁止自动调整大小，保持自定义尺寸
  }

  draw(ctx: CanvasRenderingContext2D) {
    const { width, height } = this.size;
    const titleHeight = 32;
    const contentY = titleHeight + 10;
    
    // 绘制上传区域背景 (虚线框)
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(10, contentY, width - 20, height - contentY - 10);
    ctx.setLineDash([]); // 恢复实线

    // 获取文件名
    const file = this.data['file'];
    let fileName = 'No file selected';
    if (file instanceof File) {
      fileName = file.name;
    } else if (typeof file === 'string') {
      fileName = file;
    }

    // 绘制图标 (简易云上传图标)
    ctx.fillStyle = '#888';
    ctx.beginPath();
    const cx = width / 2;
    const cy = contentY + 20;
    // Arrow
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx - 6, cy + 5);
    ctx.lineTo(cx - 2, cy + 5);
    ctx.lineTo(cx - 2, cy + 12);
    ctx.lineTo(cx + 2, cy + 12);
    ctx.lineTo(cx + 2, cy + 5);
    ctx.lineTo(cx + 6, cy + 5);
    ctx.closePath();
    ctx.fill();

    // 绘制文字
    ctx.font = '11px Arial';
    ctx.fillStyle = file ? '#ccc' : '#666';
    ctx.textAlign = 'center';
    
    // 简单的文字截断
    const maxWidth = width - 30;
    let displayText = fileName;
    if (ctx.measureText(displayText).width > maxWidth) {
      while (ctx.measureText(displayText + '...').width > maxWidth && displayText.length > 0) {
        displayText = displayText.slice(0, -1);
      }
      displayText += '...';
    }
    
    ctx.fillText(displayText, width / 2, contentY + 40);
  }
}
nodeRegistry.registerNode({
  type: 'FileUpload',
  title: '文件上传',
  category: '票据处理',
  inputs: [],
  outputs: [
    { name: 'raw_files', type: 'Blob[]' }
  ],
  properties: [
    { name: 'file', label: '选择文件', type: 'file', placeholder: '请选择票据文件' }
  ]
});

// 2. PreprocessDocs 节点
export class PreprocessDocsNode extends BaseNode {
  constructor() {
    super('PreprocessDocs');
  }
}
nodeRegistry.registerNode({
  type: 'PreprocessDocs',
  title: '文档预处理',
  category: '票据处理',
  inputs: [
    { name: 'raw_files', type: 'Blob[]' }
  ],
  outputs: [
    { name: 'preprocessed_docs', type: 'Document[]' }
  ]
});

// 3. OCR_TextRecognize 节点
export class OCRNode extends BaseNode {
  constructor() {
    super('OCR_TextRecognize');
  }
}
nodeRegistry.registerNode({
  type: 'OCR_TextRecognize',
  title: 'OCR 文字识别',
  category: '票据处理',
  inputs: [
    { name: 'preprocessed_docs', type: 'Document[]' }
  ],
  outputs: [
    { name: 'ocr_results', type: 'OCRResult[]' }
  ]
});

// 4. DocumentParser 节点
export class DocumentParserNode extends BaseNode {
  constructor() {
    super('DocumentParser');
  }
}
nodeRegistry.registerNode({
  type: 'DocumentParser',
  title: '结构化解析',
  category: '票据分析',
  inputs: [
    { name: 'ocr_results', type: 'OCRResult[]' },
    { name: 'preprocessed_docs', type: 'Document[]' } // 兼容电子文档
  ],
  outputs: [
    { name: 'structured_vouchers', type: 'Voucher[]' }
  ]
});

// 5. RuleSetLoader 节点 (新增)
export class RuleSetLoaderNode extends BaseNode {
  constructor() {
    super('RuleSetLoader');
  }
}
nodeRegistry.registerNode({
  type: 'RuleSetLoader',
  title: '审计规则加载',
  category: '审计配置',
  inputs: [], // 可以是配置输入
  outputs: [
    { name: 'rule_set', type: 'Rule[]' }
  ],
  properties: [
    { name: 'rulesFile', label: '规则文件 (.json)', type: 'file', placeholder: '选择规则文件' }
  ]
});

// 6. Validation & AuditRuleCheck 节点
export class ValidationNode extends BaseNode {
  constructor() {
    super('Validation');
  }
}
nodeRegistry.registerNode({
  type: 'Validation',
  title: '规则校验与审计',
  category: '审计校验',
  inputs: [
    { name: 'structured_vouchers', type: 'Voucher[]' },
    { name: 'rule_set', type: 'Rule[]' }
  ],
  outputs: [
    { name: 'valid_vouchers', type: 'Voucher[]' },
    { name: 'invalid_vouchers', type: 'Voucher[]' }
  ],
  properties: [
    { name: 'threshold', label: '容错阈值', type: 'number', defaultValue: 0 },
    { name: 'strictMode', label: '严格模式', type: 'boolean', defaultValue: true }
  ]
});

// 7. ManualReview 节点
export class ManualReviewNode extends BaseNode {
  constructor() {
    super('ManualReview');
  }
}
nodeRegistry.registerNode({
  type: 'ManualReview',
  title: '人工复核',
  category: '审计校验',
  inputs: [
    { name: 'invalid_vouchers', type: 'Voucher[]' },
    { name: 'preprocessed_docs', type: 'Document[]' } // 可选原始文档辅助
  ],
  outputs: [
    { name: 'reviewed_vouchers', type: 'Voucher[]' }
  ],
  properties: [
    { name: 'reviewer', label: '复核人员', type: 'select', options: ['Auditor A', 'Auditor B', 'Manager'], defaultValue: 'Auditor A' }
  ]
});

// 8. ExportResults 节点
export class ExportNode extends BaseNode {
  constructor() {
    super('ExportResults');
  }
}
nodeRegistry.registerNode({
  type: 'ExportResults',
  title: '结果导出',
  category: '审计输出',
  inputs: [
    { name: 'valid_vouchers', type: 'Voucher[]' },
    { name: 'invalid_vouchers', type: 'Voucher[]' },
    { name: 'reviewed_vouchers', type: 'Voucher[]' }
  ],
  outputs: [
    { name: 'exported_files', type: 'File[]' }
  ]
});

// 9. ArchiveAuditRecord 节点
export class ArchiveNode extends BaseNode {
  constructor() {
    super('ArchiveAuditRecord');
  }
}
nodeRegistry.registerNode({
  type: 'ArchiveAuditRecord',
  title: '审计归档',
  category: '审计输出',
  inputs: [
    { name: 'exported_files', type: 'File[]' },
    { name: 'reviewed_vouchers', type: 'Voucher[]' }
  ],
  outputs: [
    { name: 'archive_record', type: 'Record' }
  ]
});
