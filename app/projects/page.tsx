"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { db, Project } from "@/lib/db";
import { FolderKanban, ArrowRight, Calendar } from "lucide-react";

export default function ProjectList() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    const adminAuth = localStorage.getItem("isAdmin");
    if (!adminAuth) {
      router.push("/");
    } else {
      setIsAdmin(true);
      // Load projects from persistence
      setProjects(db.getProjects());
    }
  }, [router]);

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">项目列表</h1>
            <p className="text-muted-foreground mt-2">选择一个项目开始审计工作</p>
          </div>
          <Button variant="outline" onClick={() => {
            localStorage.removeItem("isAdmin");
            router.push("/");
          }}>
            退出登录
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Card key={project.id} className="hover:shadow-lg transition-shadow cursor-pointer group"
              onClick={() => router.push(`/projects/${project.id}/auth`)}
            >
              <CardHeader className="space-y-1">
                <div className="flex items-center justify-between">
                  <div className="bg-primary/10 p-2 rounded-lg group-hover:bg-primary/20 transition-colors">
                    <FolderKanban className="w-6 h-6 text-primary" />
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border ${
                    project.status === 'active' ? 'bg-green-50 text-green-700 border-green-200' :
                    project.status === 'pending' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
                    'bg-gray-50 text-gray-700 border-gray-200'
                  }`}>
                    {project.status === 'active' ? '进行中' :
                    project.status === 'pending' ? '待处理' :
                    '已归档'}
                  </span>
                </div>
                <CardTitle className="mt-4">{project.name}</CardTitle>
                <CardDescription className="line-clamp-2 min-h-[40px]">
                  {project.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col space-y-2 text-sm text-muted-foreground">
                  <div className="flex items-center">
                    <Calendar className="mr-2 h-4 w-4" />
                    上次审计: {project.lastAudit}
                  </div>
                  <div className="flex items-center pt-2">
                    <span className="text-primary flex items-center font-medium group-hover:translate-x-1 transition-transform">
                      进入项目 <ArrowRight className="ml-1 h-4 w-4" />
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
