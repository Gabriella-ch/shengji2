
export const MOCK_ADMIN_KEY = "admin123";

// --- Types ---

export interface Project {
  id: string;
  name: string;
  description: string;
  password: string; 
  status: "active" | "archived" | "pending";
  lastAudit: string;
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: "audit" | "review" | "approval" | "automatic";
  status: "pending" | "in_progress" | "completed";
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  isPreset: boolean;
  projectId?: string; // If null/undefined, it's a global preset
}

export interface FileItem {
  id: string;
  name: string;
  type: "pdf" | "image" | "doc";
  size: string;
  date: string;
  status: "analyzed" | "manual_required" | "processing";
  aiConfidence?: number;
  tags?: string[];
  categoryId: string; 
  projectId: string;
  folderId?: "ai_processed" | "manual_review" | string; // New field for folder organization
}

// --- Initial Data ---

export const INITIAL_PROJECTS: Project[] = [
  {
    id: "proj_001",
    name: "TechVision Corp 2024 审计",
    description: "TechVision Corp 年度财务审计。",
    password: "tv2024",
    status: "active",
    lastAudit: "2024-12-01",
  },
  {
    id: "proj_002",
    name: "GreenEnergy Ltd 合规",
    description: "环境合规性审计。",
    password: "ge2024",
    status: "pending",
    lastAudit: "2024-11-15",
  },
  {
    id: "proj_003",
    name: "Global Retail Inc",
    description: "第四季度业务交易审查。",
    password: "gr2024",
    status: "active",
    lastAudit: "2024-12-10",
  },
  {
    id: "proj_004",
    name: "Quantum Finance 2024",
    description: "Q4 投资组合风险评估与审计。",
    password: "qf2024",
    status: "active",
    lastAudit: "2024-12-20",
  },
  {
    id: "proj_005",
    name: "BlueSky Logistics",
    description: "供应链合规性与库存审计。",
    password: "bl2024",
    status: "archived",
    lastAudit: "2023-11-30",
  }
];

export const INITIAL_WORKFLOWS: WorkflowTemplate[] = [
  {
    id: "preset_1",
    name: "标准年度审计",
    description: "完整的审计周期，包括初步审查、现场工作和报告。",
    isPreset: true,
    steps: [
      { id: "s1", name: "初步风险评估", type: "audit", status: "pending" },
      { id: "s2", name: "内部控制审查", type: "review", status: "pending" },
      { id: "s3", name: "实质性测试", type: "audit", status: "pending" },
      { id: "s4", name: "最终审查", type: "approval", status: "pending" }
    ]
  },
  {
    id: "preset_2",
    name: "快速合规检查",
    description: "快速通道合规验证流程。",
    isPreset: true,
    steps: [
      { id: "s1", name: "文档收集", type: "automatic", status: "pending" },
      { id: "s2", name: "合规性验证", type: "audit", status: "pending" },
      { id: "s3", name: "报告生成", type: "automatic", status: "pending" }
    ]
  },
  {
    id: "preset_3",
    name: "财务欺诈调查",
    description: "针对异常交易的深度取证分析流程。",
    isPreset: true,
    steps: [
      { id: "s1", name: "交易数据提取", type: "automatic", status: "pending" },
      { id: "s2", name: "异常模式识别", type: "audit", status: "pending" },
      { id: "s3", name: "证据保全", type: "review", status: "pending" },
      { id: "s4", name: "法律合规审查", type: "approval", status: "pending" }
    ]
  }
];

export const INITIAL_FILES: FileItem[] = [
  {
    id: "f1",
    name: "business_license.pdf",
    type: "pdf",
    size: "2.4 MB",
    date: "2024-12-01",
    status: "analyzed",
    aiConfidence: 0.98,
    tags: ["营业执照", "有效"],
    categoryId: "basic",
    projectId: "proj_001",
    folderId: "ai_processed"
  },
  {
    id: "f2",
    name: "receipt_scan_001.jpg",
    type: "image",
    size: "1.1 MB",
    date: "2024-12-05",
    status: "manual_required",
    tags: ["文字不清", "收据"],
    categoryId: "finance",
    projectId: "proj_001",
    folderId: "manual_review"
  },
  {
    id: "f3",
    name: "financial_report_q3.docx",
    type: "doc",
    size: "4.5 MB",
    date: "2024-11-20",
    status: "analyzed",
    aiConfidence: 0.95,
    tags: ["财务报告", "Q3"],
    categoryId: "finance",
    projectId: "proj_001",
    folderId: "ai_processed"
  },
  {
    id: "f4",
    name: "contract_supply_chain.pdf",
    type: "pdf",
    size: "3.2 MB",
    date: "2024-12-15",
    status: "analyzed",
    aiConfidence: 0.92,
    tags: ["合同", "供应链"],
    categoryId: "business",
    projectId: "proj_001",
    folderId: "ai_processed"
  },
  {
    id: "f5",
    name: "invoice_dec_2024.jpg",
    type: "image",
    size: "0.8 MB",
    date: "2024-12-18",
    status: "manual_required",
    tags: ["发票", "模糊"],
    categoryId: "finance",
    projectId: "proj_001",
    folderId: "manual_review"
  }
];

// --- Store Logic (Client-Side Only) ---

const STORAGE_KEYS = {
  PROJECTS: "audit_ai_projects",
  WORKFLOWS: "audit_ai_workflows",
  FILES: "audit_ai_files",
};

export const db = {
  // Projects
  getProjects: (): Project[] => {
    if (typeof window === "undefined") return INITIAL_PROJECTS;
    const stored = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    if (!stored) {
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(INITIAL_PROJECTS));
      return INITIAL_PROJECTS;
    }
    return JSON.parse(stored);
  },
  
  getProject: (id: string): Project | undefined => {
    return db.getProjects().find(p => p.id === id);
  },

  // Workflows
  getWorkflows: (projectId?: string): WorkflowTemplate[] => {
    if (typeof window === "undefined") return INITIAL_WORKFLOWS;
    const stored = localStorage.getItem(STORAGE_KEYS.WORKFLOWS);
    let all: WorkflowTemplate[];
    if (!stored) {
      localStorage.setItem(STORAGE_KEYS.WORKFLOWS, JSON.stringify(INITIAL_WORKFLOWS));
      all = INITIAL_WORKFLOWS;
    } else {
      all = JSON.parse(stored);
    }
    
    // Return global presets + project specific custom workflows
    return all.filter(w => w.isPreset || (projectId && w.projectId === projectId));
  },

  addWorkflow: (workflow: WorkflowTemplate) => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem(STORAGE_KEYS.WORKFLOWS);
    const raw: WorkflowTemplate[] = stored ? JSON.parse(stored) : INITIAL_WORKFLOWS;
    
    raw.push(workflow);
    localStorage.setItem(STORAGE_KEYS.WORKFLOWS, JSON.stringify(raw));
  },

  // Files
  getFiles: (projectId: string, categoryId?: string): FileItem[] => {
    if (typeof window === "undefined") return INITIAL_FILES;
    const stored = localStorage.getItem(STORAGE_KEYS.FILES);
    let all: FileItem[];
    if (!stored) {
      localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(INITIAL_FILES));
      all = INITIAL_FILES;
    } else {
      all = JSON.parse(stored);
    }

    return all.filter(f => 
      f.projectId === projectId && 
      (!categoryId || f.categoryId === categoryId)
    );
  },

  addFile: (file: FileItem) => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem(STORAGE_KEYS.FILES);
    const raw: FileItem[] = stored ? JSON.parse(stored) : INITIAL_FILES;
    raw.push(file);
    localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(raw));
  },

  updateFile: (fileId: string, updates: Partial<FileItem>) => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem(STORAGE_KEYS.FILES);
    const raw: FileItem[] = stored ? JSON.parse(stored) : INITIAL_FILES;
    const index = raw.findIndex(f => f.id === fileId);
    if (index !== -1) {
      raw[index] = { ...raw[index], ...updates };
      localStorage.setItem(STORAGE_KEYS.FILES, JSON.stringify(raw));
    }
  }
};
