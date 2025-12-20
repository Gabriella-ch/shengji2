"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MOCK_ADMIN_KEY } from "@/lib/db";
import { motion } from "framer-motion";
import { ArrowRight, Lock, Loader2, Sparkles, Command } from "lucide-react";

export default function LoginPage() {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const router = useRouter();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      if (key === MOCK_ADMIN_KEY) {
        localStorage.setItem("isAdmin", "true");
        router.push("/projects");
      } else {
        setError("访问密钥无效，请联系管理员");
        setIsLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-screen w-full flex bg-white font-sans">
      {/* Left Side - Brand / Marketing Area (Aliyun Bailian Style - Dark Tech) */}
      <div className="hidden lg:flex lg:w-[45%] bg-[#121316] text-white flex-col relative overflow-hidden">
        {/* Dynamic Tech Background */}
        <div className="absolute inset-0">
           {/* Gradient Orbs */}
           <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] bg-orange-600/10 rounded-full blur-[100px]" />
           <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[100px]" />
           
           {/* Grid Pattern */}
           <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] opacity-20" />
        </div>

        {/* Animated Floating Elements */}
        {mounted && (
          <div className="absolute inset-0 z-0 overflow-hidden">
              {[...Array(6)].map((_, i) => (
                  <motion.div
                      key={i}
                      className="absolute bg-gradient-to-br from-orange-500/20 to-transparent rounded-lg border border-white/5 backdrop-blur-sm"
                      initial={{
                          x: Math.random() * 600,
                          y: Math.random() * 800 + 800,
                          rotate: Math.random() * 360,
                          opacity: 0
                      }}
                      animate={{
                          y: [null, Math.random() * -200],
                          rotate: [null, Math.random() * 360],
                          opacity: [0, 0.4, 0]
                      }}
                      transition={{
                          duration: 15 + Math.random() * 10,
                          repeat: Infinity,
                          ease: "linear",
                          delay: Math.random() * 5
                      }}
                      style={{
                          width: 40 + Math.random() * 60,
                          height: 40 + Math.random() * 60,
                      }}
                  />
              ))}
          </div>
        )}

        {/* Content */}
        <div className="relative z-10 flex flex-col h-full p-16 justify-between">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 bg-gradient-to-br from-[#FF6A00] to-[#FF4D00] rounded-lg flex items-center justify-center shadow-lg shadow-orange-900/20">
                <Command className="w-6 h-6 text-white" />
             </div>
             <span className="text-xl font-medium tracking-tight">Audit AI Platform</span>
          </div>

          <div className="space-y-8 mb-20">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-orange-400 mb-6">
                 <Sparkles className="w-3 h-3" />
                 <span>Powered by Tongyi Qianwen</span>
              </div>
              <h1 className="text-5xl font-medium leading-[1.15] tracking-tight mb-6">
                重塑企业<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF6A00] to-[#FFB066]">
                  智能审计体验
                </span>
              </h1>
              <p className="text-gray-400 text-lg font-light leading-relaxed max-w-md">
                融合大模型能力的下一代审计工作台。自动化文档分析、合规性检测与风险预警，让专业服务更具洞察力。
              </p>
            </motion.div>
          </div>

          <div className="flex gap-8 text-xs text-gray-500 font-mono">
             <span>v2.4.0-stable</span>
             <span>Server Status: Online</span>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form (Minimalist Clean) */}
      <div className="flex-1 flex flex-col bg-white relative">
        {/* Top Right Help */}
        <div className="absolute top-0 right-0 p-8 hidden md:flex gap-8 text-sm text-gray-500">
            <a href="#" className="hover:text-[#FF6A00] transition-colors">产品文档</a>
            <a href="#" className="hover:text-[#FF6A00] transition-colors">技术支持</a>
        </div>

        <div className="flex-1 flex items-center justify-center p-8 sm:p-12 md:p-24">
           <div className="w-full max-w-[420px] space-y-10">
              <div className="space-y-2">
                  <h2 className="text-3xl font-semibold text-gray-900 tracking-tight">登录工作台</h2>
                  <p className="text-gray-500">欢迎回来，请输入您的管理员凭证</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-6">
                  <div className="space-y-2.5">
                      <label className="text-sm font-medium text-gray-700 block">
                          Access Key
                      </label>
                      <div className="relative group">
                          <Input
                            type="password"
                            value={key}
                            onChange={(e) => {
                                setKey(e.target.value);
                                setError("");
                            }}
                            className="h-12 pl-4 pr-10 bg-gray-50 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-[#FF6A00] focus:ring-4 focus:ring-[#FF6A00]/10 transition-all rounded-lg text-base"
                            placeholder="输入管理员密钥 (admin123)"
                          />
                          <Lock className="w-5 h-5 text-gray-400 absolute right-3 top-3.5 group-focus-within:text-[#FF6A00] transition-colors" />
                      </div>
                      {error && (
                          <motion.p 
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-sm text-red-500 flex items-center mt-2"
                          >
                              <span className="w-1.5 h-1.5 bg-red-500 rounded-full mr-2" />
                              {error}
                          </motion.p>
                      )}
                  </div>

                  <Button 
                    type="submit" 
                    disabled={isLoading}
                    className="w-full h-12 bg-[#FF6A00] hover:bg-[#E55F00] text-white font-medium text-base shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 transition-all rounded-lg mt-2"
                  >
                    {isLoading ? (
                        <>
                           <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                           安全验证中...
                        </>
                    ) : (
                        <>
                           登录
                           <ArrowRight className="w-5 h-5 ml-2 opacity-80" />
                        </>
                    )}
                  </Button>
                  
                  <div className="flex items-center justify-between pt-2">
                       <label className="flex items-center space-x-2 cursor-pointer group">
                           <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-[#FF6A00] focus:ring-[#FF6A00]" />
                           <span className="text-sm text-gray-500 group-hover:text-gray-700">自动登录</span>
                       </label>
                       <a href="#" className="text-sm text-[#FF6A00] hover:text-[#E55F00] font-medium">忘记密钥?</a>
                  </div>
              </form>
              
              <div className="pt-8 border-t border-gray-100">
                  <p className="text-center text-sm text-gray-400">
                    还可以通过以下方式登录
                  </p>
                  <div className="flex justify-center gap-4 mt-4">
                      {['钉钉', '企业微信', '飞书'].map((provider) => (
                          <button key={provider} className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:border-[#FF6A00] hover:text-[#FF6A00] transition-colors text-gray-500">
                              <span className="text-xs font-medium">{provider[0]}</span>
                          </button>
                      ))}
                  </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
