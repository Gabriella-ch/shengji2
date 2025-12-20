"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Lock, ArrowLeft } from "lucide-react";
import { db, Project } from "@/lib/db";

export default function ProjectAuth() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [project, setProject] = useState<Project | null>(null);
  const router = useRouter();
  const params = useParams();
  const projectId = params.id as string;

  useEffect(() => {
    const adminAuth = localStorage.getItem("isAdmin");
    if (!adminAuth) {
      router.push("/");
      return;
    }
    
    // Load project from persistence
    const foundProject = db.getProject(projectId);
    if (foundProject) {
      setProject(foundProject);
    }
  }, [router, projectId]);

  if (!project) return <div>项目未找到</div>;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === project.password) {
      sessionStorage.setItem(`project_auth_${projectId}`, "true");
      router.push(`/projects/${projectId}/dashboard`);
    } else {
      setError("项目密码无效");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="absolute left-4 top-4">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </div>
          <div className="mx-auto mb-4 bg-primary/10 p-3 rounded-full w-fit">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <CardTitle>项目访问</CardTitle>
          <CardDescription>请输入 {project.name} 的访问密码</CardDescription>
        </CardHeader>
        <form onSubmit={handleLogin}>
          <CardContent>
            <div className="grid w-full items-center gap-4">
              <div className="flex flex-col space-y-1.5">
                <Input
                  id="password"
                  type="password"
                  placeholder="项目密码"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
          </CardContent>
          <CardFooter>
            <Button className="w-full" type="submit">进入项目</Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
