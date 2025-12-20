"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { 
  ArrowLeft, 
  FileText, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  Printer,
  Share2,
  Loader2
} from "lucide-react";
import { db, Project } from "@/lib/db";

export default function AuditReport() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const projectId = params.id as string;
  const workflowId = searchParams.get("workflow");

  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reportReady, setReportReady] = useState(false);
  const [project, setProject] = useState<Project | null>(null);

  useEffect(() => {
    const adminAuth = localStorage.getItem("isAdmin");
    const projectAuth = sessionStorage.getItem(`project_auth_${projectId}`);
    
    if (!adminAuth) router.push("/");
    else if (!projectAuth) router.push(`/projects/${projectId}/auth`);
    else {
      const p = db.getProject(projectId);
      if (p) setProject(p);
    }
  }, [router, projectId]);

  if (!project) return null;

  const handleGenerateReport = () => {
    setIsGenerating(true);
    setProgress(0);

    // Mock generation process
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsGenerating(false);
          setReportReady(true);
          return 100;
        }
        return prev + 10;
      });
    }, 300);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex items-center space-x-4">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">审计工作底稿生成</h1>
            <p className="text-muted-foreground">完成并导出 {project.name} 的审计发现</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {/* Summary Stats */}
          <Card className="md:col-span-3">
            <CardHeader>
              <CardTitle>审计摘要</CardTitle>
              <CardDescription>已处理项目和发现概览</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-700">142</div>
                  <div className="text-sm text-blue-600">已分析文档</div>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-700">98%</div>
                  <div className="text-sm text-green-600">合规率</div>
                </div>
                <div className="p-4 bg-yellow-50 rounded-lg">
                  <div className="text-2xl font-bold text-yellow-700">3</div>
                  <div className="text-sm text-yellow-600">风险标记</div>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-700">12</div>
                  <div className="text-sm text-purple-600">待审查</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Report Configuration */}
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>审计工作底稿预览</CardTitle>
              <CardDescription>标准化的审计发现与结论记录</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded-md bg-white shadow-sm min-h-[600px] flex flex-col font-serif">
                {/* Paper Header */}
                <div className="p-8 border-b-2 border-gray-100 text-center">
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">审计工作底稿</h1>
                  <h2 className="text-lg text-gray-600 mb-4">{project.name}</h2>
                  <div className="flex justify-center gap-8 text-sm text-gray-500">
                    <div>
                      <span className="font-semibold">底稿编号:</span> WP-{new Date().getFullYear()}-{project.id.slice(-3)}
                    </div>
                    <div>
                      <span className="font-semibold">编制日期:</span> {new Date().toLocaleDateString()}
                    </div>
                    <div>
                      <span className="font-semibold">编制人:</span> 审计 AI 系统
                    </div>
                  </div>
                </div>
                
                {/* Paper Content */}
                <div className="p-8 space-y-8 flex-1 overflow-y-auto max-h-[600px]">
                  
                  {/* Section 1: Objective */}
                  <section>
                    <h3 className="text-md font-bold text-gray-800 border-b border-gray-200 pb-1 mb-3 uppercase tracking-wider">
                      1. 审计目标与范围
                    </h3>
                    <p className="text-gray-700 leading-relaxed text-sm">
                      本次审计的主要目标是评估 {project.name} 在特定期间内的财务合规性与业务操作规范性。
                      审计范围涵盖了提交至系统的所有基础资料、业务交易记录及财务核算文件。
                    </p>
                  </section>

                  {/* Section 2: Methodology */}
                  <section>
                    <h3 className="text-md font-bold text-gray-800 border-b border-gray-200 pb-1 mb-3 uppercase tracking-wider">
                      2. 审计程序与方法
                    </h3>
                    <div className="text-gray-700 text-sm space-y-2">
                      <p>我们采用了以下程序获取审计证据：</p>
                      <ul className="list-disc pl-5 space-y-1">
                        <li>AI 驱动的文档智能分类与完整性检查。</li>
                        <li>针对高风险交易（如大额支出、频繁报销）的自动化实质性测试。</li>
                        <li>对异常数据的趋势分析与比对。</li>
                      </ul>
                    </div>
                  </section>

                  {/* Section 3: Findings */}
                  <section>
                    <h3 className="text-md font-bold text-gray-800 border-b border-gray-200 pb-1 mb-3 uppercase tracking-wider">
                      3. 主要审计发现
                    </h3>
                    <div className="space-y-4">
                      <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                        <h4 className="font-semibold text-gray-900 text-sm mb-1">发现 A: 文档合规性高</h4>
                        <p className="text-gray-600 text-sm">
                          经过系统分析，98% 的提交文档符合预设的合规性标准，且关键要素（如发票章、日期）识别清晰。
                        </p>
                      </div>
                      <div className="bg-orange-50 p-4 rounded-lg border border-orange-100">
                        <h4 className="font-semibold text-orange-900 text-sm mb-1 flex items-center">
                          <AlertTriangle className="w-3 h-3 mr-1.5" />
                          发现 B: 待补充的财务凭证
                        </h4>
                        <p className="text-orange-800 text-sm">
                          识别出 3 笔交易缺乏完整的原始收据支持，建议在结账前进行补充归档。涉及金额总计 ¥12,400。
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Section 4: Conclusion */}
                  <section>
                    <h3 className="text-md font-bold text-gray-800 border-b border-gray-200 pb-1 mb-3 uppercase tracking-wider">
                      4. 审计结论与建议
                    </h3>
                    <p className="text-gray-700 leading-relaxed text-sm">
                      基于执行的审计程序，我们认为除上述待补充事项外，{project.name} 的整体合规状况良好。
                      建议项目团队尽快完善缺失凭证，并持续使用自动化工具监控日常交易。
                    </p>
                  </section>

                   {/* Footer Signatures */}
                   <div className="pt-8 mt-8 border-t border-gray-200 grid grid-cols-2 gap-8">
                     <div>
                       <div className="h-10 border-b border-gray-300 mb-1"></div>
                       <p className="text-xs text-gray-500">审计人员签名</p>
                     </div>
                     <div>
                       <div className="h-10 border-b border-gray-300 mb-1"></div>
                       <p className="text-xs text-gray-500">复核人员签名</p>
                     </div>
                   </div>

                </div>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>导出选项</CardTitle>
                <CardDescription>选择格式并生成</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!reportReady ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>生成进度</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary transition-all duration-300" 
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      onClick={handleGenerateReport} 
                      disabled={isGenerating}
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          正在生成...
                        </>
                      ) : (
                        <>
                          <FileText className="w-4 h-4 mr-2" />
                          生成工作底稿
                        </>
                      )}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-center p-4 bg-green-50 text-green-700 rounded-lg mb-4">
                      <CheckCircle2 className="w-6 h-6 mr-2" />
                      <span className="font-medium">报告已就绪</span>
                    </div>
                    <Button className="w-full" variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      下载 PDF
                    </Button>
                    <Button className="w-full" variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      下载 Word (.docx)
                    </Button>
                    <Button className="w-full" variant="ghost" onClick={() => {
                      setReportReady(false);
                      setProgress(0);
                    }}>
                      重新生成
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>分发</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                 <Button variant="ghost" className="w-full justify-start" disabled={!reportReady}>
                  <Share2 className="w-4 h-4 mr-2" />
                  邮件发送给利益相关者
                </Button>
                <Button variant="ghost" className="w-full justify-start" disabled={!reportReady}>
                  <Printer className="w-4 h-4 mr-2" />
                  打印摘要
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
