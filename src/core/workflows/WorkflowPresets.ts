export interface WorkflowNodeDef {
  id: string;
  type: string;
  position: { x: number; y: number };
  params?: Record<string, any>;
  name?: string;
}

export interface WorkflowEdgeDef {
  from: string;
  to: string;
  from_slot?: number;
  to_slot?: number;
}

export interface WorkflowPreset {
  id: string;
  name: string;
  description: string;
  version?: string;
  data: {
    nodes: WorkflowNodeDef[];
    edges: WorkflowEdgeDef[];
  };
}

const CUSTOM_PRESETS_KEY = 'custom_workflow_presets';

// 审计常用预设工作流
export const workflowPresets: WorkflowPreset[] = [
  {
    id: 'excel_audit_basic',
    name: 'Excel审计基础流程',
    description: 'Excel加载 → 列名映射 → 空值清洗 → 列范围校验 → 数据预览/图表 + 文本AI + 报告生成 + 报告文件导出',
    data: {
      nodes: [
        {
          id: 'note_1',
          type: 'WorkflowNote',
          name: '工作流使用说明',
          params: {
            note_text: `📋 Excel审计基础流程使用说明

📁 文件格式要求：
• 文件类型：Excel (.xlsx)
• 必需列：发票号码、金额、日期
• 建议格式：
  - 发票号码：文本格式
  - 金额：数值格式
  - 日期：日期格式（YYYY-MM-DD）

🔧 节点操作步骤：

1. 【原始Excel加载】
   • 设置 file_path（文件路径）
   • 设置 sheet_name（工作表名称，默认 Sheet1）
   • 设置 nrows（最大读取行数，默认 5000）

2. 【列名映射】
   • 配置 mapping_json：{"发票号码":"invoice_no","金额":"amount","日期":"date"}
   • 设置 keep_other_columns（是否保留其他列）
   • 设置 strict_mode（严格模式）

3. 【空值清洗】
   • 设置 strategy（策略：drop_rows 删除空值行）
   • 设置 target_columns（目标列，* 表示所有列）
   • 设置 report_limit（报告行数限制）

4. 【金额区间校验】
   • 设置 column_name（列名：amount）
   • 设置 min_value（最小值：0）
   • 设置 max_value（最大值：200000）
   • 设置 include_bounds（是否包含边界）

5. 【数据预览】
   • 设置 max_rows（最大显示行数：50）
   • 点击节点上的👁️图标查看预览

6. 【快速图表】
   • 设置 chart_type（图表类型：bar）
   • 设置 x_column（X轴列：invoice_no）
   • 设置 y_column（Y轴列：amount）

7. 【文本理解AI（千问）】
   • 配置 AI 模型（点击工具栏"AI模型"按钮）
   • 输入 API Key 和 Base URL
   • 选择模型提供商和模型名称

8. 【审计报告生成】
   • 自动接收 AI 分析结果
   • 生成结构化审计报告

9. 【报告导出】
   • 设置 export_format（导出格式：excel）

📊 输出内容：
• 数据预览：HTML 表格格式
• 快速图表：图表配置
• AI分析结果：关键句和提取信息
• 审计报告：结构化 JSON/Dict
• 导出文件：Excel 格式报告`,
            font_size: 11,
            text_color: '#e0e0e0',
            bg_color: '#2a2a2a'
          },
          position: { x: 80, y: 20 }
        },
        {
          id: 'excel_loader',
          type: 'ExcelLoader',
          position: { x: 80, y: 120 },
          params: {
            file_path: '',
            sheet_name: 'Sheet1',
            nrows: 5000,
          },
          name: '原始Excel加载',
        },
        {
          id: 'column_mapper',
          type: 'ColumnMapperNode',
          position: { x: 360, y: 120 },
          params: {
            mapping_json: '{"发票号码":"invoice_no","金额":"amount","日期":"date"}',
            keep_other_columns: true,
            strict_mode: false,
          },
          name: '列名映射',
        },
        {
          id: 'null_cleaner',
          type: 'NullValueCleanerNode',
          position: { x: 640, y: 120 },
          params: {
            strategy: 'drop_rows',
            target_columns: '*',
            report_limit: 50,
          },
          name: '空值清洗',
        },
        {
          id: 'range_validator',
          type: 'ExcelColumnValidator',
          position: { x: 920, y: 40 },
          params: {
            column_name: 'amount',
            min_value: 0,
            max_value: 200000,
            include_bounds: true,
            report_limit: 100,
          },
          name: '金额区间校验',
        },
        {
          id: 'preview_table',
          type: 'DataFrameToTableNode',
          position: { x: 920, y: 200 },
          params: {
            max_rows: 50,
            include_index: false,
          },
          name: '数据预览',
        },
        {
          id: 'quick_plot',
          type: 'QuickPlotNode',
          position: { x: 1200, y: 200 },
          params: {
            chart_type: 'bar',
            x_column: 'invoice_no',
            y_column: 'amount',
            title: '发票金额分布',
            legend_show: false,
          },
          name: '快速图表',
        },
        {
          id: 'text_ai',
          type: 'TextUnderstandingAI',
          position: { x: 1200, y: 40 },
          params: {
            text_data: '请根据前面对金额区间校验的异常结果，总结主要风险点，并给出文字说明。',
            task_type: 'summarize',
          },
          name: '文本理解AI（千问）',
        },
        {
          id: 'report_generation',
          type: 'ReportGeneration',
          position: { x: 1480, y: 40 },
          params: {},
          name: '审计报告生成',
        },
        {
          id: 'export_report',
          type: 'ExportReportNode',
          position: { x: 1760, y: 40 },
          params: {
            export_format: 'excel'
          },
          name: '报告导出(Excel)',
        },
      ],
      edges: [
        // DataFrame 主链路
        { from: 'excel_loader', to: 'column_mapper', from_slot: 0, to_slot: 0 },
        { from: 'column_mapper', to: 'null_cleaner', from_slot: 0, to_slot: 0 },
        { from: 'null_cleaner', to: 'range_validator', from_slot: 0, to_slot: 0 },
        { from: 'null_cleaner', to: 'preview_table', from_slot: 0, to_slot: 0 },
        { from: 'null_cleaner', to: 'quick_plot', from_slot: 0, to_slot: 0 },
        // 文本AI链路：把校验报告传给文本AI，再把摘要传给报告生成
        { from: 'range_validator', to: 'text_ai', from_slot: 1, to_slot: 0 }, // report -> text_data
        { from: 'text_ai', to: 'report_generation', from_slot: 1, to_slot: 0 }, // key_sentences -> 违规事项记录
        // 报告结构化结果导出为文件
        { from: 'report_generation', to: 'export_report', from_slot: 0, to_slot: 0 }, // 审计结果 -> audit_result
      ],
    },
  },
  {
    id: 'invoice_ocr_audit',
    name: '票据OCR审计流程',
    description: '文件上传 → 文档预处理 → OCR识别 → 结构化解析 → 规则加载 → 规则校验 → 人工复核 → 结果导出（含AI摘要）→ 审计归档',
    data: {
      nodes: [
        {
          id: 'note_2',
          type: 'WorkflowNote',
          name: '工作流使用说明',
          params: {
            note_text: `📋 票据OCR审计流程使用说明

📁 文件格式要求：
• 文件类型：PDF 或图片文件（.pdf, .jpg, .png）
• 内容要求：包含发票、收据等票据信息
• 建议格式：
  - PDF：单页或多页，清晰可读
  - 图片：分辨率建议 300 DPI 以上

🔧 节点操作步骤：

1. 【票据文件上传】
   • 在项目文件区上传文件
   • 或设置 file_path（文件路径）
   • 设置 workflow_id（工作流ID）

2. 【文档预处理】
   • 自动处理文档格式
   • 优化图像质量

3. 【OCR文字识别】
   • 自动识别票据中的文字
   • 输出文本内容

4. 【结构化解析】
   • 解析票据结构化信息
   • 提取关键字段（金额、日期等）

5. 【规则加载】
   • 加载审计规则集
   • 配置规则文件路径

6. 【规则校验】
   • 根据规则集校验票据
   • 输出校验结果

7. 【人工复核】
   • 对异常结果进行人工复核
   • 标记复核状态

8. 【结果导出】
   • 设置 export_format（导出格式）
   • 导出审计结果

9. 【审计归档】
   • 归档审计记录
   • 保存审计轨迹

📊 输出内容：
• OCR识别结果：文本内容
• 结构化数据：JSON 格式
• 校验结果：规则匹配结果
• 复核记录：人工复核标记
• 归档记录：审计归档信息`,
            font_size: 11,
            text_color: '#e0e0e0',
            bg_color: '#2a2a2a'
          },
          position: { x: 80, y: 20 }
        },
        {
          id: 'file_upload',
          type: 'FileUpload',
          position: { x: 80, y: 120 },
          params: {
            file_path: '',
            workflow_id: 'invoice_ocr_audit_v1',
          },
          name: '票据文件上传',
        },
        {
          id: 'preprocess_docs',
          type: 'PreprocessDocs',
          position: { x: 360, y: 120 },
          name: '文档预处理',
        },
        {
          id: 'ocr_node',
          type: 'OCR_TextRecognize',
          position: { x: 640, y: 120 },
          name: 'OCR文字识别',
        },
        {
          id: 'doc_parser',
          type: 'DocumentParser',
          position: { x: 920, y: 120 },
          name: '结构化解析',
        },
        {
          id: 'rule_loader',
          type: 'RuleSetLoader',
          position: { x: 920, y: 280 },
          params: {
            // 建议在界面中选择本地规则文件
          },
          name: '审计规则加载',
        },
        {
          id: 'validation',
          type: 'Validation',
          position: { x: 1200, y: 120 },
          params: {
            threshold: 0,
            strictMode: true,
          },
          name: '规则校验与审计',
        },
        {
          id: 'manual_review',
          type: 'ManualReview',
          position: { x: 1480, y: 120 },
          params: {
            reviewer: 'Auditor A',
          },
          name: '人工复核',
        },
        {
          id: 'text_ai_ocr',
          type: 'TextUnderstandingAI',
          position: { x: 1480, y: 20 },
          params: {
            text_data: '请对异常凭证生成摘要与复核要点。',
            task_type: 'summarize',
          },
          name: '文本AI摘要',
        },
        {
          id: 'export_results',
          type: 'ExportResults',
          position: { x: 1760, y: 120 },
          name: '结果导出',
        },
        {
          id: 'export_report_ocr',
          type: 'ExportReportNode',
          position: { x: 2040, y: 20 },
          params: {
            export_format: 'excel'
          },
          name: 'AI审计报告导出',
        },
        {
          id: 'archive_audit',
          type: 'ArchiveAuditRecord',
          position: { x: 2040, y: 120 },
          name: '审计归档',
        },
      ],
      edges: [
        // 文件流与票据结构化链路
        { from: 'file_upload', to: 'preprocess_docs', from_slot: 0, to_slot: 0 },
        { from: 'preprocess_docs', to: 'ocr_node', from_slot: 0, to_slot: 0 },
        { from: 'ocr_node', to: 'doc_parser', from_slot: 0, to_slot: 0 },
        // 规则与校验
        { from: 'doc_parser', to: 'validation', from_slot: 0, to_slot: 0 },
        { from: 'rule_loader', to: 'validation', from_slot: 0, to_slot: 1 },
        // 人工复核链路
        { from: 'validation', to: 'manual_review', from_slot: 1, to_slot: 0 },
        { from: 'preprocess_docs', to: 'manual_review', from_slot: 0, to_slot: 1 },
        // 结果导出与归档链路
        { from: 'validation', to: 'export_results', from_slot: 0, to_slot: 0 },
        { from: 'validation', to: 'export_results', from_slot: 1, to_slot: 1 },
        { from: 'manual_review', to: 'export_results', from_slot: 0, to_slot: 2 },
        { from: 'export_results', to: 'archive_audit', from_slot: 0, to_slot: 0 },
        { from: 'manual_review', to: 'archive_audit', from_slot: 0, to_slot: 1 },
        // AI 摘要链路
        { from: 'validation', to: 'text_ai_ocr', from_slot: 1, to_slot: 0 },
        { from: 'text_ai_ocr', to: 'export_results', from_slot: 1, to_slot: 3 },
        // AI 结果+异常明细一并生成结构化审计结果，再导出文件
        { from: 'validation', to: 'export_report_ocr', from_slot: 1, to_slot: 0 }, // 异常凭证摘要 -> audit_result
      ],
    },
  },
  {
    id: 'business_audit_flow',
    name: '业务审计全流程',
    description: '审计启动 → 数据采集 → 风险评估 → 合规性审查 → 实地盘点 → 报告生成 → 整改跟踪',
    data: {
      nodes: [
        {
          id: 'note_3',
          type: 'WorkflowNote',
          name: '工作流使用说明',
          params: {
            note_text: `📋 业务审计全流程使用说明

📁 文件格式要求：
• 审计通知书：PDF 或 Word 文档
• 财务数据：Excel 格式（.xlsx）
• 工程档案：PDF 或图片文件
• 合同文件：PDF 格式

🔧 节点操作步骤：

1. 【审计启动】
   • 上传审计通知书
   • 设置审计范围和目标

2. 【数据采集】
   • 采集财务数据
   • 采集工程档案
   • 采集合同文件

3. 【风险评估】
   • 分析财务数据
   • 分析工程档案
   • 识别高风险领域

4. 【合规性审查】
   • 审查合同文件
   • 检查合规性
   • 输出违规事项记录

5. 【实地盘点】
   • 根据高风险领域进行实地盘点
   • 记录盘点差异

6. 【文本理解AI（业务总结）】
   • 配置 AI 模型
   • 输入违规记录进行总结

7. 【报告生成】
   • 整合违规事项、盘点差异、AI摘要
   • 生成结构化审计报告

8. 【整改跟踪】
   • 跟踪整改建议执行情况

📊 输出内容：
• 高风险领域清单
• 违规事项记录
• 盘点差异报告
• AI业务总结
• 正式审计报告
• 整改建议书`,
            font_size: 11,
            text_color: '#e0e0e0',
            bg_color: '#2a2a2a'
          },
          position: { x: 80, y: 20 }
        },
        {
          id: 'audit_start',
          type: 'AuditStart',
          position: { x: 80, y: 100 },
          params: {
            // 可在属性中上传审计通知书
          },
          name: '审计启动',
        },
        {
          id: 'data_collection',
          type: 'DataCollection',
          position: { x: 360, y: 100 },
          name: '数据采集',
        },
        {
          id: 'risk_assessment',
          type: 'AuditRiskAssessment',
          position: { x: 640, y: 100 },
          name: '风险评估',
        },
        {
          id: 'compliance_check',
          type: 'ComplianceCheck',
          position: { x: 920, y: 60 },
          name: '合规性审查',
        },
        {
          id: 'field_check',
          type: 'FieldCheck',
          position: { x: 920, y: 180 },
          name: '实地盘点',
        },
        {
          id: 'report_generation_biz',
          type: 'ReportGeneration',
          position: { x: 1200, y: 100 },
          name: '报告生成',
        },
        {
          id: 'rectification_track',
          type: 'RectificationTrack',
          position: { x: 1480, y: 100 },
          name: '整改跟踪',
        },
        {
          id: 'text_ai_summary',
          type: 'TextUnderstandingAI',
          position: { x: 1200, y: 260 },
          params: {
            text_data: '请根据本次业务审计的高风险领域和合规性审查结果，总结本次审计的关键发现和整改建议。',
            task_type: 'summarize',
          },
          name: '文本理解AI（业务总结）',
        },
      ],
      edges: [
        { from: 'audit_start', to: 'data_collection', from_slot: 1, to_slot: 0 }, // 资料需求清单
        { from: 'data_collection', to: 'risk_assessment', from_slot: 0, to_slot: 0 }, // 财务数据
        { from: 'data_collection', to: 'risk_assessment', from_slot: 1, to_slot: 1 }, // 工程档案
        { from: 'risk_assessment', to: 'compliance_check', from_slot: 1, to_slot: 1 }, // 重点审计对象
        { from: 'data_collection', to: 'compliance_check', from_slot: 2, to_slot: 0 }, // 合同文件
        { from: 'risk_assessment', to: 'field_check', from_slot: 0, to_slot: 1 }, // 高风险领域清单
        { from: 'field_check', to: 'report_generation_biz', from_slot: 0, to_slot: 1 }, // 盘点差异报告
        { from: 'compliance_check', to: 'report_generation_biz', from_slot: 0, to_slot: 0 }, // 违规事项记录
        { from: 'report_generation_biz', to: 'rectification_track', from_slot: 1, to_slot: 0 }, // 整改建议书
        // 文本理解 AI：输入违规记录，输出摘要给报告生成（作为线索/说明）
        { from: 'compliance_check', to: 'text_ai_summary', from_slot: 0, to_slot: 0 }, // 违规事项记录 -> 文本数据
        { from: 'text_ai_summary', to: 'report_generation_biz', from_slot: 1, to_slot: 2 }, // 关键句 -> 利益输送线索
      ],
    },
  },
  // ===== 新增预设工作流 =====
  {
    id: 'payment_risk_text_ai',
    name: '付款舞弊快速体检',
    description: '付款数据映射/清洗 → 金额区间校验 → AI 风险摘要 → 报告生成（供应商/大额付款场景）→ Excel 报告导出',
    data: {
      nodes: [
        {
          id: 'note_4',
          type: 'WorkflowNote',
          name: '工作流使用说明',
          params: {
            note_text: `📋 付款舞弊快速体检使用说明

📁 文件格式要求：
• 文件类型：Excel (.xlsx)
• 必需列：金额、业务类型、收款方
• 建议格式：
  - 金额：数值格式
  - 业务类型：文本格式
  - 收款方：文本格式

🔧 节点操作步骤：

1. 【付款数据加载】
   • 设置 file_path（文件路径）
   • 设置 sheet_name（工作表名称）

2. 【列名映射】
   • 配置 mapping_json：{"金额":"amount","业务类型":"biz_type","收款方":"vendor"}
   • 设置 keep_other_columns（保留其他列）
   • 设置 strict_mode（严格模式）

3. 【空值清洗】
   • 设置 strategy（策略：drop_rows）
   • 设置 target_columns（目标列）

4. 【金额区间校验】
   • 设置 column_name（列名：amount）
   • 设置 min_value 和 max_value
   • 设置 include_bounds（是否包含边界）

5. 【AI风险摘要】
   • 配置 AI 模型
   • 输入校验报告进行风险分析

6. 【报告生成】
   • 自动接收 AI 分析结果
   • 生成结构化审计报告

7. 【报告导出(Excel)】
   • 设置 export_format（导出格式：excel）

📊 输出内容：
• 异常付款数据：DataFrame
• 校验报告：文本格式
• AI风险摘要：关键句和提取信息
• 审计报告：结构化 JSON/Dict
• 导出文件：Excel 格式报告`,
            font_size: 11,
            text_color: '#e0e0e0',
            bg_color: '#2a2a2a'
          },
          position: { x: 80, y: 20 }
        },
        {
          id: 'excel_loader_pay',
          type: 'ExcelLoader',
          position: { x: 80, y: 160 },
          params: { file_path: '', sheet_name: 'Sheet1' },
          name: '付款数据加载'
        },
        {
          id: 'mapper_pay',
          type: 'ColumnMapperNode',
          position: { x: 320, y: 160 },
          params: { mapping_json: '{"金额":"amount","业务类型":"biz_type","收款方":"vendor"}', keep_other_columns: true, strict_mode: false },
          name: '列名映射'
        },
        {
          id: 'cleaner_pay',
          type: 'NullValueCleanerNode',
          position: { x: 560, y: 160 },
          params: { strategy: 'drop_rows', target_columns: '*', report_limit: 100 },
          name: '空值清洗'
        },
        {
          id: 'validator_pay',
          type: 'ExcelColumnValidator',
          position: { x: 800, y: 100 },
          params: { column_name: 'amount', min_value: 0, max_value: 200000, report_limit: 50 },
          name: '金额区间校验'
        },
        {
          id: 'text_ai_pay',
          type: 'TextUnderstandingAI',
          position: { x: 1040, y: 100 },
          params: { text_data: '请根据校验报告，提炼主要风险点和异常摘要。', task_type: 'summarize' },
          name: '文本理解AI'
        },
        {
          id: 'report_pay',
          type: 'ReportGeneration',
          position: { x: 1280, y: 120 },
          params: {},
          name: '报告生成'
        },
        {
          id: 'export_report_pay',
          type: 'ExportReportNode',
          position: { x: 1520, y: 120 },
          params: { export_format: 'excel' },
          name: '付款舞弊报告导出(Excel)'
        }
      ],
      edges: [
        { from: 'excel_loader_pay', to: 'mapper_pay', from_slot: 0, to_slot: 0 },
        { from: 'mapper_pay', to: 'cleaner_pay', from_slot: 0, to_slot: 0 },
        { from: 'cleaner_pay', to: 'validator_pay', from_slot: 0, to_slot: 0 },
        { from: 'validator_pay', to: 'text_ai_pay', from_slot: 1, to_slot: 0 }, // 报告 -> 文本数据
        { from: 'text_ai_pay', to: 'report_pay', from_slot: 1, to_slot: 2 }, // 关键句 -> 利益输送线索
        { from: 'report_pay', to: 'export_report_pay', from_slot: 0, to_slot: 0 } // 审计结果 -> 报告导出
      ]
    }
  },
  {
    id: 'inventory_check_flow',
    name: '库存盘点与整改',
    description: '数据采集 → 风险评估 → 合规审查 → 实地盘点 → 报告生成 → 整改跟踪',
    data: {
      nodes: [
        {
          id: 'note_inventory',
          type: 'WorkflowNote',
          name: '工作流使用说明',
          params: {
            note_text: `📋 库存盘点与整改工作流使用说明

📁 数据与文件要求：
• 盘点底稿：Excel (.xlsx)，包含存货编号、名称、账面数量、实盘数量、单价等
• 相关合同/采购单：建议在项目文件区提前整理好

🔧 节点操作步骤：

1. 【审计启动】
   • 明确本次库存盘点的范围、仓库、时间点
   • 可在节点属性中记录审计目标和关注重点

2. 【数据采集】
   • 从项目文件区或本地导入盘点底稿和相关支持性文件
   • 确保关键字段（存货编号、数量、单价）格式正确

3. 【风险评估】
   • 利用采集到的底稿数据进行差异分析
   • 识别高风险存货类别或仓库（如高金额、高周转、长期滞销等）

4. 【合规性审查】
   • 结合合同、采购单等资料检查采购/入库是否合规
   • 输出违规事项记录，为后续盘点与整改提供线索

5. 【实地盘点】
   • 根据高风险领域生成实地盘点清单
   • 记录实盘数量与账面数量差异，并形成差异报告

6. 【文本理解AI（可选）】
   • 可将差异报告和违规事项作为输入，生成盘点结论摘要

7. 【报告生成与整改跟踪】
   • 综合风险评估、合规审查和盘点差异，生成库存盘点审计报告
   • 在“整改跟踪”节点中记录整改责任人、措施和完成情况

📊 输出内容：
• 盘点差异报告（包含数量差异和金额影响）
• 违规事项及合规性检查结论
• AI摘要（如启用）：关键风险与整改建议
• 库存盘点审计报告与整改跟踪记录`,
            font_size: 11,
            text_color: '#e0e0e0',
            bg_color: '#2a2a2a'
          },
          position: { x: 80, y: 20 }
        },
        { id: 'audit_start_inv', type: 'AuditStart', position: { x: 80, y: 100 }, name: '审计启动' },
        { id: 'data_collection_inv', type: 'DataCollection', position: { x: 320, y: 100 }, name: '数据采集' },
        { id: 'risk_inv', type: 'AuditRiskAssessment', position: { x: 560, y: 100 }, name: '风险评估' },
        { id: 'compliance_inv', type: 'ComplianceCheck', position: { x: 800, y: 60 }, name: '合规性审查' },
        { id: 'field_inv', type: 'FieldCheck', position: { x: 800, y: 200 }, name: '实地盘点' },
        { id: 'text_ai_inv', type: 'TextUnderstandingAI', position: { x: 1040, y: 60 }, params: { task_type: 'summarize' }, name: '文本理解AI' },
        { id: 'report_inv', type: 'ReportGeneration', position: { x: 1280, y: 100 }, name: '报告生成' },
        { id: 'rectify_inv', type: 'RectificationTrack', position: { x: 1520, y: 120 }, name: '整改跟踪' }
      ],
      edges: [
        { from: 'audit_start_inv', to: 'data_collection_inv', from_slot: 0, to_slot: 0 },
        { from: 'data_collection_inv', to: 'risk_inv', from_slot: 0, to_slot: 0 },
        { from: 'risk_inv', to: 'compliance_inv', from_slot: 1, to_slot: 1 }, // 重点审计对象
        { from: 'data_collection_inv', to: 'compliance_inv', from_slot: 2, to_slot: 0 }, // 合同文件
        { from: 'risk_inv', to: 'field_inv', from_slot: 0, to_slot: 1 }, // 高风险领域清单
        { from: 'field_inv', to: 'report_inv', from_slot: 0, to_slot: 1 }, // 盘点差异报告
        { from: 'compliance_inv', to: 'report_inv', from_slot: 0, to_slot: 0 }, // 违规事项记录
        { from: 'compliance_inv', to: 'text_ai_inv', from_slot: 0, to_slot: 0 }, // 违规事项记录 -> 文本AI
        { from: 'text_ai_inv', to: 'report_inv', from_slot: 1, to_slot: 2 }, // 关键句 -> 利益输送线索
        { from: 'report_inv', to: 'rectify_inv', from_slot: 1, to_slot: 0 } // 整改建议书
      ]
    }
  },
  // invoice_ocr_light 已移除，避免与 OCR 流程重合
  {
    id: 'invoice_review_strict',
    name: '票据OCR+双AI严格复核',
    description: '上传→预处理→OCR→解析→规则→严格校验→AI预复核摘要→人工复核→AI终态摘要→导出→归档',
    data: {
      nodes: [
        {
          id: 'note_invoice_strict',
          type: 'WorkflowNote',
          name: '工作流使用说明',
          params: {
            note_text: `📋 票据OCR+双AI严格复核使用说明

📁 文件格式要求：
• 支持 PDF、JPG、PNG 等常见票据扫描件
• 建议使用清晰度较高的扫描件（建议 300 DPI 以上）

🔧 节点操作步骤：

1. 【文件上传】
   • 在项目文件区上传发票/收据等票据影像
   • 也可在节点属性中配置本地文件路径

2. 【文档预处理】
   • 自动进行旋转、裁剪、去噪等增强处理
   • 目的是提高后续 OCR 识别准确率

3. 【OCR识别】
   • 对票据影像进行文字识别
   • 输出原始文字内容，供结构化解析节点使用

4. 【结构化解析】
   • 将 OCR 文本解析为结构化字段：金额、税额、开票日期、购销方等
   • 若字段提取异常，可在此节点检查和调整解析规则

5. 【规则加载与严格校验】
   • 在“规则加载”节点中配置或加载本地审计规则集
   • “规则校验”节点设置 strictMode=true，确保异常不过滤

6. 【AI预复核摘要】
   • 将规则校验结果（特别是异常凭证）输入到“AI预复核摘要”节点
   • 生成复核要点摘要，帮助人工快速理解问题焦点

7. 【人工复核】
   • 审计人员根据 AI 提示和原始票据进行人工复核
   • 在节点中记录复核结论、责任人及时间

8. 【AI终态摘要】
   • 基于人工复核结果生成终态复核摘要
   • 可用于报告附录或工作底稿说明

9. 【结果导出与归档】
   • “结果导出”节点将校验与复核结果汇总导出（如 Excel）
   • “审计归档”节点记录归档路径与关键索引信息

📊 输出内容：
• 结构化票据数据（字段级 JSON/表格）
• 规则校验结果与异常清单
• AI 预复核与终态摘要
• 人工复核记录与责任链
• 导出文件与审计归档记录`,
            font_size: 11,
            text_color: '#e0e0e0',
            bg_color: '#2a2a2a'
          },
          position: { x: 80, y: 20 }
        },
        { id: 'file_upload_strict', type: 'FileUpload', position: { x: 80, y: 220 }, name: '文件上传' },
        { id: 'preprocess_strict', type: 'PreprocessDocs', position: { x: 320, y: 220 }, name: '文档预处理' },
        { id: 'ocr_strict', type: 'OCR_TextRecognize', position: { x: 560, y: 220 }, name: 'OCR识别' },
        { id: 'parser_strict', type: 'DocumentParser', position: { x: 800, y: 220 }, name: '结构化解析' },
        { id: 'rules_strict', type: 'RuleSetLoader', position: { x: 1040, y: 200 }, name: '规则加载' },
        { id: 'validation_strict', type: 'Validation', position: { x: 1280, y: 220 }, params: { threshold: 0.1, strictMode: true }, name: '规则校验' },
        { id: 'text_ai_strict_pre', type: 'TextUnderstandingAI', position: { x: 1520, y: 140 }, params: { task_type: 'summarize', text_data: '请对异常凭证生成复核要点摘要。' }, name: 'AI预复核摘要' },
        { id: 'manual_review_strict', type: 'ManualReview', position: { x: 1520, y: 220 }, name: '人工复核' },
        { id: 'text_ai_strict_final', type: 'TextUnderstandingAI', position: { x: 1760, y: 140 }, params: { task_type: 'summarize', text_data: '请汇总复核后的要点与结论，生成终态摘要。' }, name: 'AI终态摘要' },
        { id: 'export_strict', type: 'ExportResults', position: { x: 1980, y: 220 }, name: '结果导出' },
        { id: 'archive_strict', type: 'ArchiveAuditRecord', position: { x: 2220, y: 220 }, name: '审计归档' }
      ],
      edges: [
        { from: 'file_upload_strict', to: 'preprocess_strict', from_slot: 0, to_slot: 0 },
        { from: 'preprocess_strict', to: 'ocr_strict', from_slot: 0, to_slot: 0 },
        { from: 'ocr_strict', to: 'parser_strict', from_slot: 0, to_slot: 0 },
        { from: 'parser_strict', to: 'validation_strict', from_slot: 0, to_slot: 0 },
        { from: 'rules_strict', to: 'validation_strict', from_slot: 0, to_slot: 1 },
        // 异常 -> AI预复核摘要 -> 人工复核
        { from: 'validation_strict', to: 'text_ai_strict_pre', from_slot: 1, to_slot: 0 },
        { from: 'text_ai_strict_pre', to: 'manual_review_strict', from_slot: 1, to_slot: 0 },
        { from: 'validation_strict', to: 'manual_review_strict', from_slot: 1, to_slot: 1 },
        // 合规/异常直达导出
        { from: 'validation_strict', to: 'export_strict', from_slot: 0, to_slot: 0 },
        { from: 'validation_strict', to: 'export_strict', from_slot: 1, to_slot: 1 },
        { from: 'manual_review_strict', to: 'export_strict', from_slot: 0, to_slot: 2 },
        // 复核后再做终态摘要，写回导出备注
        { from: 'manual_review_strict', to: 'text_ai_strict_final', from_slot: 0, to_slot: 0 },
        { from: 'text_ai_strict_final', to: 'export_strict', from_slot: 1, to_slot: 3 },
        // 归档
        { from: 'export_strict', to: 'archive_strict', from_slot: 0, to_slot: 0 },
        { from: 'manual_review_strict', to: 'archive_strict', from_slot: 0, to_slot: 1 }
      ]
    }
  },
  {
    id: 'contract_compliance_loop',
    name: '合同合规与复核闭环',
    description: '审计启动 → 数据采集 → 合同合规审查 → AI摘要 → 报告生成 → 整改跟踪（招采/合同合规专用）',
    data: {
      nodes: [
        {
          id: 'note_contract_cc',
          type: 'WorkflowNote',
          name: '工作流使用说明',
          params: {
            note_text: `📋 合同合规与复核闭环工作流使用说明

📁 文件与数据要求：
• 合同文本：PDF/Word（建议转换为 PDF 以便统一管理）
• 采购/招投标相关资料：包括招标文件、评标报告、供应商信息等

🔧 节点操作步骤：

1. 【审计启动】
   • 明确审计范围：如工程合同、物资采购合同、服务外包合同等
   • 在属性中记录项目名称、被审计单位、时间范围等基础信息

2. 【数据采集】
   • 从项目文件区选取相关合同、采购资料和基础数据
   • 按“合同文件”“重点对象/资料”等分类整理

3. 【合同合规审查】
   • 将合同文件及相关资料输入到“合同合规审查”节点
   • 节点根据预设规则或模型，对关键条款、签批流程、额度控制、关联交易等进行检查
   • 输出违规事项记录和风险提示

4. 【合规摘要AI】
   • 将违规事项记录输送至“合规摘要AI”节点
   • 自动生成整改摘要与建议，突出高风险合同和典型问题

5. 【报告生成】
   • 汇总违规事项和 AI 摘要，形成合同合规审计报告主体
   • 可扩展为分合同/项目的明细附表

6. 【整改跟踪】
   • 将整改建议书输出到“整改跟踪”节点
   • 在该节点中登记整改责任人、整改期限和落实进度，实现闭环管理

📊 输出内容：
• 合同合规检查结果与违规事项清单
• AI 生成的整改摘要与建议
• 合同合规审计报告
• 整改建议书与整改跟踪记录`,
            font_size: 11,
            text_color: '#e0e0e0',
            bg_color: '#2a2a2a'
          },
          position: { x: 80, y: 20 }
        },
        { id: 'audit_start_cc', type: 'AuditStart', position: { x: 80, y: 100 }, name: '审计启动' },
        { id: 'data_collection_cc', type: 'DataCollection', position: { x: 320, y: 100 }, name: '数据采集' },
        { id: 'compliance_cc', type: 'ComplianceCheck', position: { x: 560, y: 80 }, name: '合同合规审查' },
        { id: 'text_ai_cc', type: 'TextUnderstandingAI', position: { x: 800, y: 60 }, params: { task_type: 'summarize', text_data: '请对合规审查的违规事项生成整改摘要与建议。' }, name: '合规摘要AI' },
        { id: 'report_cc', type: 'ReportGeneration', position: { x: 1040, y: 100 }, name: '报告生成' },
        { id: 'rectify_cc', type: 'RectificationTrack', position: { x: 1280, y: 120 }, name: '整改跟踪' }
      ],
      edges: [
        { from: 'audit_start_cc', to: 'data_collection_cc', from_slot: 0, to_slot: 0 },
        { from: 'data_collection_cc', to: 'compliance_cc', from_slot: 2, to_slot: 0 }, // 合同文件
        { from: 'data_collection_cc', to: 'compliance_cc', from_slot: 1, to_slot: 1 }, // 重点对象/资料
        { from: 'compliance_cc', to: 'text_ai_cc', from_slot: 0, to_slot: 0 }, // 违规事项 -> AI
        { from: 'text_ai_cc', to: 'report_cc', from_slot: 1, to_slot: 0 }, // 关键句 -> 报告
        { from: 'compliance_cc', to: 'report_cc', from_slot: 0, to_slot: 1 }, // 违规事项 -> 报告输入
        { from: 'report_cc', to: 'rectify_cc', from_slot: 1, to_slot: 0 } // 整改建议书 -> 跟踪
      ]
    }
  },
  // ===== 默认工作流（优化版：面向审计结果） =====
  {
    id: 'audit_demo_mock_v1',
    name: '审计示例工作流（完整版）',
    description: 'Excel加载 → 列名映射 → 空值清洗 → 金额范围校验 → 异常预览/图表 → AI风险摘要 → 报告生成 → Excel报告导出（面向结果）',
    version: '2.0',
    data: {
      nodes: [
        {
          id: 'n1',
          type: 'WorkflowNote',
          name: '工作流使用说明',
          params: {
            note_text: `📋 审计示例工作流使用说明

📁 文件格式要求：
• 文件类型：Excel (.xlsx)
• 必需列：发票号码、金额、日期
• 建议格式：
  - 发票号码：文本格式（如 INV-001）
  - 金额：数值格式
  - 日期：日期格式（YYYY-MM-DD）

🔧 节点操作步骤：

1. 【加载Excel】节点
   • 在属性面板中设置 file_path（或通过项目文件区上传文件）
   • 设置 sheet_name（默认 Sheet1）
   • 设置 nrows（最大读取行数，默认 5000）

2. 【标准化列名】节点
   • 配置列名映射：{"发票号码":"invoice_no","金额":"amount","日期":"date"}
   • 设置 keep_other_columns（是否保留其他列）
   • 设置 strict_mode（严格模式）

3. 【空值清洗】节点
   • 设置 target_columns（目标列，如 amount,date）
   • 选择 strategy（策略：drop_rows 删除空值行）
   • 设置 report_limit（报告行数限制）

4. 【金额范围校验】节点
   • 设置 column_name（列名：amount）
   • 设置 min_value（最小值：0）
   • 设置 max_value（最大值：20000）
   • 设置 include_bounds（是否包含边界）

5. 【异常数据预览】节点
   • 设置 max_rows（最大显示行数：20）
   • 点击节点上的👁️图标查看预览

6. 【异常分布图】节点
   • 设置 chart_type（图表类型：bar）
   • 设置 x_column（X轴列：invoice_no）
   • 设置 y_column（Y轴列：amount）

7. 【AI风险摘要】节点
   • 配置 AI 模型（点击工具栏"AI模型"按钮）
   • 输入 API Key 和 Base URL
   • 选择模型提供商和模型名称
   • 设置 task_type（任务类型：summarize）

8. 【审计报告生成】节点
   • 自动接收 AI 分析结果
   • 生成结构化审计报告

9. 【报告导出(Excel)】节点
   • 设置 export_format（导出格式：excel）
   • 设置 save_path（保存路径：output/reports）
   • 设置 file_name_template（文件名模板）

📊 输出内容：
• 异常数据预览：HTML 表格格式
• 异常分布图：图表配置
• AI风险摘要：关键句和提取信息
• 正式审计报告：结构化 JSON/Dict
• 导出文件：Excel 格式报告（位于 storage/output/reports/）

💡 提示：
• 所有文件路径相对于项目存储根目录
• 结果文件会自动保存，可在节点内查看保存路径
• 建议先运行数据清洗和校验节点，确认数据质量后再进行 AI 分析`,
            font_size: 11,
            text_color: '#e0e0e0',
            bg_color: '#2a2a2a'
          },
          position: { x: 80, y: 20 }
        },
        {
          id: 'n2',
          type: 'ExcelLoader',
          name: '加载Excel',
          params: {
            file_path: '',
            sheet_name: 'Sheet1',
            nrows: 5000
          },
          position: { x: 80, y: 200 }
        },
        {
          id: 'n3',
          type: 'ColumnMapperNode',
          name: '标准化列名',
          params: {
            mapping_json: '{"发票号码":"invoice_no","金额":"amount","日期":"date"}',
            keep_other_columns: false,
            strict_mode: true
          },
          position: { x: 320, y: 200 }
        },
        {
          id: 'n4',
          type: 'NullValueCleanerNode',
          name: '空值清洗',
          params: {
            target_columns: 'amount,date',
            strategy: 'drop_rows',
            report_limit: 50
          },
          position: { x: 560, y: 200 }
        },
        {
          id: 'n5',
          type: 'ExcelColumnValidator',
          name: '金额范围校验',
          params: {
            column_name: 'amount',
            min_value: 0,
            max_value: 20000,
            include_bounds: true,
            report_limit: 100
          },
          position: { x: 800, y: 120 }
        },
        {
          id: 'n7',
          type: 'DataFrameToTableNode',
          name: '异常数据预览',
          params: {
            max_rows: 20,
            include_index: false
          },
          position: { x: 800, y: 280 }
        },
        {
          id: 'n8',
          type: 'QuickPlotNode',
          name: '异常分布图',
          params: {
            chart_type: 'bar',
            x_column: 'invoice_no',
            y_column: 'amount',
            title: '异常金额分布',
            legend_show: true
          },
          position: { x: 1040, y: 280 }
        },
        {
          id: 'n9',
          type: 'TextUnderstandingAI',
          name: 'AI风险摘要',
          params: {
            text_data: '请根据金额范围校验的异常结果，总结主要风险点、异常金额分布特征，并给出审计建议。',
            task_type: 'summarize',
            provider: 'qwen',
            model: 'qwen-max'
          },
          position: { x: 1040, y: 120 }
        },
        {
          id: 'n10',
          type: 'ReportGeneration',
          name: '审计报告生成',
          params: {},
          position: { x: 1280, y: 120 }
        },
        {
          id: 'n11',
          type: 'ExportReportResult',
          name: '报告导出(Excel)',
          params: {
            export_format: 'excel',
            save_path: 'output/reports',
            file_name_template: 'audit_report_{timestamp}',
            show_preview: true,
            auto_open: false
          },
          position: { x: 1520, y: 120 }
        }
      ],
      edges: [
        { from: 'n2', to: 'n3', from_slot: 0, to_slot: 0 },
        { from: 'n3', to: 'n4', from_slot: 0, to_slot: 0 },
        { from: 'n4', to: 'n5', from_slot: 0, to_slot: 0 },
        { from: 'n5', to: 'n7', from_slot: 0, to_slot: 0 },
        { from: 'n5', to: 'n8', from_slot: 0, to_slot: 0 },
        // AI分析链路：校验报告 -> AI摘要 -> 报告生成
        { from: 'n5', to: 'n9', from_slot: 1, to_slot: 0 }, // report (STRING) -> text_data (STRING)
        { from: 'n9', to: 'n10', from_slot: 1, to_slot: 0 }, // key_sentences (STRING) -> 违规事项记录 (STRING)
        // 报告生成 -> 导出
        { from: 'n10', to: 'n11', from_slot: 0, to_slot: 0 } // 正式审计报告 (DICT) -> audit_result (DICT)
      ]
    }
  }
];

export function getPresetById(id: string): WorkflowPreset | undefined {
  return getAllPresets().find((p) => p.id === id);
}

export function getAllPresets(): WorkflowPreset[] {
  return [...workflowPresets, ...loadCustomPresets()];
}

export function loadCustomPresets(): WorkflowPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function saveCustomPreset(preset: WorkflowPreset) {
  const current = loadCustomPresets();
  const filtered = current.filter(p => p.id !== preset.id);
  filtered.push(preset);
  localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(filtered));
}


