"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  ArrowLeft, 
  Folder, 
  FileText, 
  Bot, 
  User, 
  Image as ImageIcon, 
  FileSearch,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { db, Project, FileItem } from "@/lib/db";

export default function FileManager() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const projectId = params.id as string;
  const categoryId = searchParams.get("category");
  
  const [activeTab, setActiveTab] = useState<"ai" | "manual">("ai");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    const adminAuth = localStorage.getItem("isAdmin");
    const projectAuth = sessionStorage.getItem(`project_auth_${projectId}`);
    
    if (!adminAuth) router.push("/");
    else if (!projectAuth) router.push(`/projects/${projectId}/auth`);
    else {
      const p = db.getProject(projectId);
      if (p) setProject(p);
      
      const loadedFiles = db.getFiles(projectId, categoryId || undefined);
      setFiles(loadedFiles);
    }
  }, [router, projectId, categoryId]);

  if (!project) return null;

  const handleFileUpload = () => {
    setIsUploading(true);
    // Simulate upload
    setTimeout(() => {
      const newFile: FileItem = {
        id: `f_${Date.now()}`,
        name: `uploaded_doc_${Math.floor(Math.random() * 1000)}.pdf`,
        type: "pdf",
        size: "1.5 MB",
        date: new Date().toISOString().split('T')[0],
        status: "processing", // Initial status
        tags: ["新上传"],
        categoryId: categoryId || "other",
        projectId: projectId,
        folderId: "processing_queue" // Put in processing queue first
      };
      
      db.addFile(newFile);
      setFiles(prev => [...prev, newFile]);
      setIsUploading(false);
      setActiveTab("manual"); // Switch to manual/processing view
    }, 1500);
  };

  const handleAIImageRecognition = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      
      const updatedFiles = files.map(f => {
        // Process images in manual/processing folder
        if ((f.folderId === "manual_review" || f.folderId === "processing_queue") && f.type === "image") {
           const isSuccess = Math.random() > 0.3; // 70% success rate
           const updated: FileItem = { 
             ...f, 
             status: isSuccess ? "analyzed" : "manual_required", 
             folderId: isSuccess ? "ai_processed" : "manual_review",
             aiConfidence: isSuccess ? 0.85 + Math.random() * 0.14 : 0.4, 
             tags: [...(f.tags || []), "图像识别完成"] 
           };
           db.updateFile(f.id, updated);
           return updated;
        }
        return f;
      });
      setFiles(updatedFiles);
    }, 2000);
  };

  const handleAIDocumentAnalysis = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      
      const updatedFiles = files.map(f => {
        // Process docs in manual/processing folder
        if ((f.folderId === "manual_review" || f.folderId === "processing_queue") && (f.type === "pdf" || f.type === "doc")) {
           const isSuccess = Math.random() > 0.2; // 80% success rate
           const updated: FileItem = { 
             ...f, 
             status: isSuccess ? "analyzed" : "manual_required", 
             folderId: isSuccess ? "ai_processed" : "manual_review",
             aiConfidence: isSuccess ? 0.85 + Math.random() * 0.14 : 0.3, 
             tags: [...(f.tags || []), "文档分析完成"] 
           };
           db.updateFile(f.id, updated);
           return updated;
        }
        return f;
      });
      setFiles(updatedFiles);
    }, 2000);
  };

  // Filter based on "Folders" concept
  const aiFiles = files.filter(f => f.folderId === "ai_processed" || f.status === "analyzed");
  const manualFiles = files.filter(f => f.folderId === "manual_review" || f.status === "manual_required" || f.folderId === "processing_queue");

  const displayFiles = activeTab === "ai" ? aiFiles : manualFiles;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {categoryId ? (categoryId === 'basic' ? '基础资料类' : categoryId === 'business' ? '业务交易类' : categoryId === 'finance' ? '财务核算类' : categoryId === 'compliance' ? '合规证明类' : '其他辅助类') : "所有文件"}
              </h1>
              <p className="text-muted-foreground">{project.name}</p>
            </div>
          </div>
          <div className="flex space-x-2">
            <Button onClick={handleFileUpload} disabled={isUploading}>
              {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
              上传文件
            </Button>
          </div>
        </div>

        {/* Folder / Tab Navigation */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div 
            onClick={() => setActiveTab("ai")}
            className={`cursor-pointer p-4 rounded-xl border-2 transition-all ${
              activeTab === "ai" 
                ? "border-primary bg-primary/5 shadow-sm" 
                : "border-transparent bg-white hover:bg-gray-50"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${activeTab === "ai" ? "bg-primary text-white" : "bg-gray-100 text-gray-500"}`}>
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">AI 处理文件夹</h3>
                <p className="text-sm text-muted-foreground">已自动分析归档 ({aiFiles.length})</p>
              </div>
            </div>
          </div>

          <div 
            onClick={() => setActiveTab("manual")}
            className={`cursor-pointer p-4 rounded-xl border-2 transition-all ${
              activeTab === "manual" 
                ? "border-orange-500 bg-orange-50 shadow-sm" 
                : "border-transparent bg-white hover:bg-gray-50"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${activeTab === "manual" ? "bg-orange-500 text-white" : "bg-gray-100 text-gray-500"}`}>
                <User className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">人工审查文件夹</h3>
                <p className="text-sm text-muted-foreground">待处理或 AI 无法识别 ({manualFiles.length})</p>
              </div>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <Card className="min-h-[500px]">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>
                  {activeTab === "ai" ? "AI 智能归档区" : "人工处理区"}
                </CardTitle>
                <CardDescription>
                  {activeTab === "ai" 
                    ? "此处存放所有 AI 置信度高且自动分类的文件。" 
                    : "此处存放新上传、AI 无法识别或置信度低的文件。"}
                </CardDescription>
              </div>
              {activeTab === "manual" && (
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    onClick={handleAIImageRecognition}
                    disabled={isProcessing}
                    className="border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                  >
                    {isProcessing ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <ImageIcon className="w-4 h-4 mr-2" />
                    )}
                    1. 运行图片识别 AI
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={handleAIDocumentAnalysis}
                    disabled={isProcessing}
                    className="border-purple-200 hover:bg-purple-50 hover:text-purple-600"
                  >
                    {isProcessing ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <FileSearch className="w-4 h-4 mr-2" />
                    )}
                    2. 运行文档分析 AI
                  </Button>
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {displayFiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground border-2 border-dashed rounded-lg">
                <Folder className="w-12 h-12 mb-4 text-gray-300" />
                <p>此文件夹为空</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {displayFiles.map((file) => (
                  <div 
                    key={file.id} 
                    className={`group border rounded-lg p-4 transition-all cursor-pointer bg-white relative overflow-hidden ${
                      file.status === 'manual_required' ? 'border-orange-200 hover:border-orange-400' : 'hover:border-primary'
                    }`}
                  >
                    {file.status === "manual_required" && (
                      <div className="absolute top-0 right-0 w-16 h-16 pointer-events-none">
                         <div className="absolute transform rotate-45 bg-orange-500 text-white text-[10px] py-1 right-[-35px] top-[15px] w-[120px] text-center font-bold shadow-sm">
                           需人工
                         </div>
                      </div>
                    )}
                    
                    <div className="flex items-start justify-between mb-2">
                      <div className="p-2 bg-gray-50 rounded-lg group-hover:bg-gray-100">
                        {file.type === "image" ? (
                          <ImageIcon className="w-6 h-6 text-blue-500" />
                        ) : file.type === "pdf" ? (
                          <FileText className="w-6 h-6 text-red-500" />
                        ) : (
                          <FileText className="w-6 h-6 text-blue-600" />
                        )}
                      </div>
                      {file.status === "analyzed" && (
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
                          {Math.round((file.aiConfidence || 0) * 100)}%
                        </span>
                      )}
                    </div>
                    <h3 className="font-medium truncate mb-1 pr-4" title={file.name}>
                      {file.name}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-3">
                      {file.size} • {file.date}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {file.tags?.map((tag) => (
                        <span key={tag} className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600 border border-gray-200">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
