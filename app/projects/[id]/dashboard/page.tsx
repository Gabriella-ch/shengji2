"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db, Project } from "@/lib/db";
import { 
  Building2, 
  Receipt, 
  Calculator, 
  Scale, 
  FileText,
  ArrowLeft,
  LogOut
} from "lucide-react";

const CATEGORIES = [
  {
    id: "basic",
    title: "基础资料类",
    description: "客户主体与背景信息",
    icon: Building2,
    color: "text-blue-600",
    bg: "bg-blue-100"
  },
  {
    id: "business",
    title: "业务交易类",
    description: "企业经营活动的原始记录",
    icon: Receipt,
    color: "text-green-600",
    bg: "bg-green-100"
  },
  {
    id: "finance",
    title: "财务核算类",
    description: "会计处理的直接依据",
    icon: Calculator,
    color: "text-purple-600",
    bg: "bg-purple-100"
  },
  {
    id: "compliance",
    title: "合规证明类",
    description: "外部监管与法律要求",
    icon: Scale,
    color: "text-orange-600",
    bg: "bg-orange-100"
  },
  {
    id: "other",
    title: "其他辅助类",
    description: "补充验证或背景支持",
    icon: FileText,
    color: "text-gray-600",
    bg: "bg-gray-100"
  }
];

export default function ProjectDashboard() {
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    const adminAuth = localStorage.getItem("isAdmin");
    const projectAuth = sessionStorage.getItem(`project_auth_${projectId}`);
    
    if (!adminAuth) {
      router.push("/");
    } else if (!projectAuth) {
      router.push(`/projects/${projectId}/auth`);
    } else {
      const found = db.getProject(projectId);
      if (found) setProject(found);
    }
  }, [router, projectId]);

  if (!project) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="outline" size="icon" onClick={() => router.push("/projects")}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
              <p className="text-muted-foreground">项目仪表盘</p>
            </div>
          </div>
          <Button variant="ghost" onClick={() => {
            sessionStorage.removeItem(`project_auth_${projectId}`);
            router.push(`/projects/${projectId}/auth`);
          }}>
            <LogOut className="w-4 h-4 mr-2" />
            退出项目
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <Card 
                key={category.id} 
                className="hover:shadow-lg transition-all cursor-pointer hover:-translate-y-1"
                onClick={() => router.push(`/projects/${projectId}/files?category=${category.id}`)}
              >
                <CardHeader>
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${category.bg}`}>
                    <Icon className={`w-6 h-6 ${category.color}`} />
                  </div>
                  <CardTitle>{category.title}</CardTitle>
                  <CardDescription>{category.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="ghost" className="w-full justify-between group">
                    查看文件 
                    <ArrowLeft className="w-4 h-4 rotate-180 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold tracking-tight">工作流</h2>
            <Button onClick={() => router.push(`/projects/${projectId}/workflow`)}>
              管理工作流
            </Button>
          </div>
          {/* Workflow preview section can go here */}
          <Card className="bg-slate-50 border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <p>配置自动审计工作流并生成报告</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
