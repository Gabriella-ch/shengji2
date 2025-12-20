"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { 
  ArrowLeft, 
  GitBranch, 
  Play, 
  Plus, 
  Save, 
  Settings, 
  Trash2,
  Workflow,
  CheckCircle2,
  Clock
} from "lucide-react";
import { db, Project, WorkflowTemplate, WorkflowStep } from "@/lib/db";

export default function WorkflowBuilder() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  
  const [activeTab, setActiveTab] = useState<"presets" | "custom">("presets");
  const [workflows, setWorkflows] = useState<WorkflowTemplate[]>([]);
  const [customSteps, setCustomSteps] = useState<WorkflowStep[]>([]);
  const [newWorkflowName, setNewWorkflowName] = useState("");
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowTemplate | null>(null);
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    const adminAuth = localStorage.getItem("isAdmin");
    const projectAuth = sessionStorage.getItem(`project_auth_${projectId}`);
    
    if (!adminAuth) router.push("/");
    else if (!projectAuth) router.push(`/projects/${projectId}/auth`);
    else {
      const p = db.getProject(projectId);
      if (p) setProject(p);
      
      const loadedWorkflows = db.getWorkflows(projectId);
      setWorkflows(loadedWorkflows);
    }
  }, [router, projectId]);

  if (!project) return null;

  const handleAddStep = () => {
    const newStep: WorkflowStep = {
      id: `custom_${Date.now()}`,
      name: "新审计步骤",
      type: "audit",
      status: "pending"
    };
    setCustomSteps([...customSteps, newStep]);
  };

  const handleSaveCustomWorkflow = () => {
    if (!newWorkflowName) return;
    
    const newWorkflow: WorkflowTemplate = {
      id: `custom_wf_${Date.now()}`,
      name: newWorkflowName,
      description: "自定义用户工作流",
      isPreset: false,
      steps: customSteps,
      projectId: projectId
    };

    db.addWorkflow(newWorkflow);
    setWorkflows([...workflows, newWorkflow]);
    setNewWorkflowName("");
    setCustomSteps([]);
    setActiveTab("presets");
  };

  const handleSaveAsPreset = () => {
    if (!newWorkflowName) return;
    
    const newWorkflow: WorkflowTemplate = {
      id: `preset_custom_${Date.now()}`,
      name: newWorkflowName,
      description: "已保存的用户预设工作流",
      isPreset: true,
      steps: customSteps,
      projectId: projectId
    };

    db.addWorkflow(newWorkflow);
    setWorkflows([...workflows, newWorkflow]);
    setNewWorkflowName("");
    setCustomSteps([]);
    setActiveTab("presets");
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center space-x-4 mb-8">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">工作流构建器</h1>
            <p className="text-muted-foreground">管理 {project.name} 的审计流程</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Sidebar / List */}
          <div className="md:col-span-4 space-y-4">
            <div className="flex space-x-1 bg-white p-1 rounded-lg border w-full">
              <button
                onClick={() => setActiveTab("presets")}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === "presets" 
                    ? "bg-primary text-primary-foreground shadow-sm" 
                    : "text-muted-foreground hover:bg-gray-100"
                }`}
              >
                预设工作流
              </button>
              <button
                onClick={() => setActiveTab("custom")}
                className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === "custom" 
                    ? "bg-primary text-primary-foreground shadow-sm" 
                    : "text-muted-foreground hover:bg-gray-100"
                }`}
              >
                自定义新建
              </button>
            </div>

            <div className="space-y-3">
              {activeTab === "presets" && workflows.map((wf) => (
                <Card 
                  key={wf.id}
                  className={`cursor-pointer transition-all hover:border-primary ${activeWorkflow?.id === wf.id ? "border-primary ring-1 ring-primary" : ""}`}
                  onClick={() => setActiveWorkflow(wf)}
                >
                  <CardHeader className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {wf.isPreset ? (
                          <Workflow className="w-4 h-4 text-blue-500" />
                        ) : (
                          <GitBranch className="w-4 h-4 text-purple-500" />
                        )}
                        <CardTitle className="text-sm font-medium">{wf.name}</CardTitle>
                      </div>
                      {!wf.isPreset && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">自定义</span>}
                    </div>
                    <CardDescription className="text-xs mt-1 line-clamp-2">
                      {wf.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}

              {activeTab === "custom" && (
                <Card className="border-dashed">
                  <CardHeader className="p-4 text-center">
                    <div className="mx-auto bg-gray-100 p-2 rounded-full w-fit mb-2">
                      <Plus className="w-6 h-6 text-gray-400" />
                    </div>
                    <CardTitle className="text-sm">从零开始构建</CardTitle>
                    <CardDescription className="text-xs">
                      添加步骤以创建全新的审计工作流
                    </CardDescription>
                  </CardHeader>
                </Card>
              )}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="md:col-span-8">
            {activeTab === "presets" && activeWorkflow ? (
              <Card className="h-full">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{activeWorkflow.name}</CardTitle>
                      <CardDescription>{activeWorkflow.description}</CardDescription>
                    </div>
                    <Button onClick={() => router.push(`/projects/${projectId}/report?workflow=${activeWorkflow.id}`)}>
                      <Play className="w-4 h-4 mr-2" />
                      启动此工作流
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="relative space-y-8 pl-8 before:absolute before:left-3.5 before:top-2 before:h-[95%] before:w-0.5 before:bg-gray-200">
                    {activeWorkflow.steps.map((step, index) => (
                      <div key={step.id} className="relative">
                        <div className="absolute -left-[34px] bg-white p-1 rounded-full border-2 border-gray-200">
                          <div className="w-3 h-3 bg-gray-300 rounded-full" />
                        </div>
                        <Card>
                          <CardContent className="p-4 flex items-center justify-between">
                            <div>
                              <h4 className="font-semibold text-sm">{step.name}</h4>
                              <p className="text-xs text-muted-foreground capitalize">
                                {step.type === 'audit' ? '审计程序' : 
                                 step.type === 'review' ? '复核程序' : 
                                 step.type === 'approval' ? '审批程序' : 
                                 step.type === 'automatic' ? '自动化程序' : step.type}
                              </p>
                            </div>
                            <div className="flex items-center text-xs text-muted-foreground">
                              <Clock className="w-3 h-3 mr-1" />
                              预计耗时: 2-4小时
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : activeTab === "custom" ? (
              <Card className="h-full">
                <CardHeader>
                  <CardTitle>新建自定义工作流</CardTitle>
                  <CardDescription>配置您的审计步骤，可保存为模板以供将来使用</CardDescription>
                  <div className="flex gap-2 mt-4">
                    <Input 
                      placeholder="工作流名称 (例如: 2024年度专项审计)" 
                      value={newWorkflowName}
                      onChange={(e) => setNewWorkflowName(e.target.value)}
                      className="max-w-md"
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {customSteps.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground bg-gray-50 rounded-lg border border-dashed">
                        <p>暂无步骤，请点击下方按钮添加</p>
                      </div>
                    )}
                    {customSteps.map((step, index) => (
                      <div key={step.id} className="flex items-center gap-2 group">
                        <div className="w-8 h-8 flex items-center justify-center bg-blue-100 text-blue-600 rounded-full text-sm font-bold">
                          {index + 1}
                        </div>
                        <Input 
                          value={step.name}
                          onChange={(e) => {
                            const newSteps = [...customSteps];
                            newSteps[index].name = e.target.value;
                            setCustomSteps(newSteps);
                          }}
                          className="flex-1"
                          placeholder="输入步骤名称"
                        />
                        <select 
                          className="h-10 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          value={step.type}
                          onChange={(e) => {
                            const newSteps = [...customSteps];
                            newSteps[index].type = e.target.value as any;
                            setCustomSteps(newSteps);
                          }}
                        >
                          <option value="audit">审计</option>
                          <option value="review">复核</option>
                          <option value="approval">审批</option>
                          <option value="automatic">自动</option>
                        </select>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-red-500 opacity-50 hover:opacity-100 transition-opacity"
                          onClick={() => {
                            const newSteps = customSteps.filter((_, i) => i !== index);
                            setCustomSteps(newSteps);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                    
                    <Button variant="outline" className="w-full border-dashed py-6 text-muted-foreground hover:text-primary hover:border-primary" onClick={handleAddStep}>
                      <Plus className="w-4 h-4 mr-2" />
                      添加新的审计步骤
                    </Button>
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between border-t pt-6">
                  <Button variant="outline" onClick={() => {
                    setCustomSteps([]);
                    setNewWorkflowName("");
                  }}>
                    重置
                  </Button>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={handleSaveAsPreset} disabled={!newWorkflowName || customSteps.length === 0}>
                      <Save className="w-4 h-4 mr-2" />
                      保存为预设
                    </Button>
                    <Button onClick={handleSaveCustomWorkflow} disabled={!newWorkflowName || customSteps.length === 0}>
                      <Play className="w-4 h-4 mr-2" />
                      仅保存并使用
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground border-2 border-dashed rounded-lg bg-gray-50/50">
                <div className="text-center">
                  <Workflow className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium text-gray-900">选择或创建一个工作流</p>
                  <p className="text-sm text-gray-500 mt-1">从左侧列表选择预设，或者新建一个自定义工作流</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
