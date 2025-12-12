import asyncio
import uuid
import traceback
import os
import pandas as pd
import json
from typing import Dict, Any, List
from concurrent.futures import ThreadPoolExecutor
from app.core.registry import node_registry
from app.api.websocket import manager as ws_manager
from app.core.data_manager import data_manager
from app.core.config import settings
from app.core.logger import get_logger

logger = get_logger(__name__)

class PromptExecutor:
    def __init__(self):
        self.running_tasks = {}
        # 自定义线程池，用于卸载 CPU 密集型任务
        self.thread_pool = ThreadPoolExecutor(max_workers=settings.MAX_CONCURRENT_TASKS)
        # 信号量，限制并发执行的工作流数量
        self.semaphore = asyncio.Semaphore(settings.MAX_CONCURRENT_TASKS)
    
    def shutdown(self):
        """
        Gracefully shutdown the executor and clean up resources.
        Should be called on application shutdown.
        """
        logger.info("executor_shutdown_started")
        self.thread_pool.shutdown(wait=True)
        logger.info("executor_shutdown_completed")

    async def execute_graph(
        self, 
        prompt_id: str, 
        client_id: str, 
        graph_data: Dict[str, Any],
        project_id: str = None
    ):
        """
        执行图的主循环 (Async)
        使用 Semaphore 限制并发数，防止资源耗尽
        
        Args:
            prompt_id: 执行任务 ID (也作为 run_id)
            client_id: WebSocket 客户端 ID
            graph_data: 图数据
            project_id: 项目 ID (可选，如果提供则输出保存到项目目录)
        """
        async with self.semaphore:  # 限制并发执行数量
            logger.info("workflow_execution_started",
                       prompt_id=prompt_id,
                       project_id=project_id or "temp",
                       active_tasks=settings.MAX_CONCURRENT_TASKS - self.semaphore._value)
            
            try:
                # 整个工作流执行添加超时保护
                await asyncio.wait_for(
                    self._execute_graph_internal(prompt_id, client_id, graph_data, project_id),
                    timeout=settings.TASK_TIMEOUT_SECONDS
                )
            except asyncio.TimeoutError:
                error_msg = f"Workflow execution timeout after {settings.TASK_TIMEOUT_SECONDS}s"
                logger.error("workflow_timeout",
                            prompt_id=prompt_id,
                            timeout_seconds=settings.TASK_TIMEOUT_SECONDS)
                await ws_manager.send_personal_message({
                    "type": "execution_error",
                    "prompt_id": prompt_id,
                    "error": error_msg
                }, client_id)
            except Exception as e:
                error_msg = f"Workflow execution failed: {str(e)}"
                logger.error("workflow_execution_failed",
                            prompt_id=prompt_id,
                            error=str(e),
                            exc_info=True)
                await ws_manager.send_personal_message({
                    "type": "execution_error",
                    "prompt_id": prompt_id,
                    "error": error_msg,
                    "traceback": traceback.format_exc()
                }, client_id)

    async def _execute_graph_internal(
        self, 
        prompt_id: str, 
        client_id: str, 
        graph_data: Dict[str, Any],
        project_id: str = None
    ):
        """
        内部执行逻辑（从原 execute_graph 提取）
        
        Args:
            prompt_id: 执行任务 ID
            client_id: WebSocket 客户端 ID
            graph_data: 图数据
            project_id: 项目 ID (决定输出目录)
        """
        # 确定输出目录
        if project_id:
            from app.core.project_manager import project_manager
            run_dir = project_manager.get_run_dir(project_id, prompt_id)
            output_dir = os.path.join(run_dir, "outputs")
            cache_dir = os.path.join(run_dir, "cache")
        else:
            # 临时执行，使用旧的输出目录
            output_dir = "output"
            cache_dir = os.path.join("cache", prompt_id)
            os.makedirs(cache_dir, exist_ok=True)
        
        # 1. 解析 DAG 并获取拓扑排序
        sorted_nodes = self._topological_sort(graph_data)
        logger.info("workflow_dag_sorted",
                   prompt_id=prompt_id,
                   execution_order=sorted_nodes,
                   output_dir=output_dir)
        
        # 2. 执行上下文缓存 (存储节点输出)
        # 格式: { node_id: (output0, output1, ...) }
        results_cache = {} 
        
        total_steps = len(sorted_nodes)

        for step, node_id in enumerate(sorted_nodes):
            node_def = graph_data[node_id]
            class_type = node_def["class_type"]
            node_class = node_registry.get_node_class(class_type)
            
            if not node_class:
                raise ValueError(f"Unknown node class: {class_type}")

            # 3. 通知前端: 开始执行该节点
            await ws_manager.send_personal_message({
                "type": "executing",
                "node": node_id,
                "step": step + 1,
                "max_steps": total_steps
            }, client_id)

            # 4. 准备输入参数 (解析依赖)
            inputs = self._resolve_inputs(node_def.get("inputs", {}), results_cache)
            
            # 5. 实例化并执行
            instance = node_class()
            func_name = getattr(node_class, "FUNCTION", "execute")
            func = getattr(instance, func_name)
            
            logger.debug("node_execution_started",
                        prompt_id=prompt_id,
                        node_id=node_id,
                        class_type=class_type)
            
            # 支持同步和异步节点方法
            # 对于同步方法，使用线程池卸载以防止阻塞事件循环
            if asyncio.iscoroutinefunction(func):
                outputs = await func(**inputs)
            else:
                # 将同步 CPU 密集型操作卸载到线程池
                loop = asyncio.get_event_loop()
                outputs = await loop.run_in_executor(self.thread_pool, lambda: func(**inputs))

            # 确保输出是元组 (即使只有一个输出)
            if not isinstance(outputs, tuple):
                outputs = (outputs,)
            
            # 6. 缓存结果 & 持久化
            results_cache[node_id] = outputs
            
            # 处理输出以便前端展示 & Parquet 缓存
            ui_outputs = []
            for idx, val in enumerate(outputs):
                # 使用 DataManager 进行 Parquet 缓存 (Audit Trail / High Performance Cache)
                # 注意: 这里我们同时保留了内存对象 (val) 和磁盘缓存
                # 在内存不足场景下，可以只保留路径，下次使用 data_manager.load_intermediate()
                if isinstance(val, pd.DataFrame):
                    cache_path = data_manager.save_intermediate(
                        prompt_id, node_id, val, idx,
                        custom_cache_dir=cache_dir if project_id else None
                    )
                
                if isinstance(val, pd.DataFrame):
                    # 保存 DataFrame 为 Excel (供前端下载)
                    filename = f"{prompt_id}_{node_id}_{idx}.xlsx"
                    filepath = os.path.join(output_dir, filename)
                    val.to_excel(filepath, index=False)
                    
                    # 生成下载 URL (项目执行使用相对路径，临时执行使用 /output)
                    if project_id:
                        download_url = f"{settings.API_BASE_URL}/projects/{project_id}/runs/{prompt_id}/outputs/{filename}"
                    else:
                        download_url = f"{settings.API_BASE_URL}/output/{filename}"
                    
                    ui_outputs.append({
                        "type": "file", 
                        "url": download_url,
                        "preview": val.head(5).to_dict(orient="records"),
                        "cache_path": cache_path # 调试用
                    })
                else:
                    ui_outputs.append({
                        "type": "text",
                        "value": str(val)
                    })

            # 7. 通知前端: 节点执行完成，带上结果
            await ws_manager.send_personal_message({
                "type": "executed", 
                "node": node_id,
                "output": ui_outputs
            }, client_id)

        logger.info("workflow_execution_completed",
                   prompt_id=prompt_id,
                   project_id=project_id or "temp")
        await ws_manager.send_personal_message({
            "type": "status", 
            "status": { "exec_info": { "queue_remaining": 0 } }
        }, client_id)

    def _topological_sort(self, graph: Dict[str, Any]) -> List[str]:
        """
        简单的拓扑排序
        """
        # 1. 构建邻接表和入度表
        adj = {node: [] for node in graph}
        in_degree = {node: 0 for node in graph}
        
        for node_id, node_def in graph.items():
            inputs = node_def.get("inputs", {})
            for key, val in inputs.items():
                # 检查是否是引用类型 ["node_id", slot_index]
                if isinstance(val, list) and len(val) == 2 and isinstance(val[0], str):
                    dep_node_id = val[0]
                    # 只有当引用的是图中的节点时才算依赖
                    if dep_node_id in graph:
                        adj[dep_node_id].append(node_id)
                        in_degree[node_id] += 1

        # 2. Kahn 算法
        queue = [n for n in graph if in_degree[n] == 0]
        sorted_nodes = []
        
        while queue:
            u = queue.pop(0)
            sorted_nodes.append(u)
            
            for v in adj[u]:
                in_degree[v] -= 1
                if in_degree[v] == 0:
                    queue.append(v)
                    
        if len(sorted_nodes) != len(graph):
            raise ValueError("Graph contains cycles!")
            
        return sorted_nodes

    def _resolve_inputs(self, inputs_def: Dict[str, Any], results_cache: Dict[str, Any]) -> Dict[str, Any]:
        """
        解析输入参数，将 ["node_id", slot] 替换为实际值
        """
        resolved = {}
        for key, val in inputs_def.items():
            if isinstance(val, list) and len(val) == 2 and isinstance(val[0], str):
                # 这是一个引用
                dep_node_id, slot_index = val
                if dep_node_id not in results_cache:
                    raise ValueError(f"Dependency {dep_node_id} not computed yet!")
                
                outputs = results_cache[dep_node_id]
                # 越界检查
                if slot_index >= len(outputs):
                    raise ValueError(f"Output index {slot_index} out of range for node {dep_node_id}")
                    
                resolved[key] = outputs[slot_index]
            else:
                # 普通值
                resolved[key] = val
        return resolved

# 全局单例
executor = PromptExecutor()
