from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks, Depends
from fastapi.responses import FileResponse
from typing import List
from pydantic import BaseModel
from datetime import datetime
import os
import uuid
from app.core.project_manager import project_manager, ProjectMetadata, Project
from app.core.executor import executor
from app.api.auth_routes import get_current_user
from app.models.user import User
import mimetypes

router = APIRouter(prefix="/projects", tags=["projects"])

from app.core.config import settings


class CreateProjectRequest(BaseModel):
    name: str
    description: str = ""


class SaveWorkflowRequest(BaseModel):
    workflow: dict


@router.post("/", response_model=ProjectMetadata)
async def create_project(
    request: CreateProjectRequest,
    current_user: User = Depends(get_current_user)
):
    """创建新项目"""
    try:
        metadata = project_manager.create_project(
            name=request.name,
            description=request.description
        )
        return metadata
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create project: {str(e)}")


@router.get("/", response_model=List[ProjectMetadata])
async def list_projects(current_user: User = Depends(get_current_user)):
    """列出所有项目"""
    try:
        projects = project_manager.list_projects()
        return projects
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list projects: {str(e)}")


@router.get("/storage-path")
async def get_storage_path(
    current_user: User = Depends(get_current_user)
):
    """获取存储路径配置"""
    import os
    storage_path = os.path.abspath(settings.STORAGE_PATH)
    return {"storage_path": storage_path}


@router.get("/{project_id}", response_model=Project)
async def get_project(
    project_id: str,
    current_user: User = Depends(get_current_user)
):
    """获取项目详情"""
    project = project_manager.get_project(project_id)
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return project


@router.put("/{project_id}")
async def update_project(
    project_id: str,
    request: CreateProjectRequest,
    current_user: User = Depends(get_current_user)
):
    """更新项目信息（名称和描述）"""
    project = project_manager.get_project(project_id)
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # 更新项目元数据
    project.metadata.name = request.name
    project.metadata.description = request.description
    project.metadata.updated_at = datetime.now().isoformat()
    
    # 保存更新后的元数据（使用反射访问私有方法，或创建公开方法）
    metadata_path = os.path.join(
        project_manager._get_project_dir(project_id), 
        "metadata.json"
    )
    import json
    with open(metadata_path, "w", encoding="utf-8") as f:
        json.dump(project.metadata.model_dump(), f, ensure_ascii=False, indent=2)
    
    return project.metadata


@router.put("/{project_id}/workflow")
async def save_workflow(
    project_id: str,
    request: SaveWorkflowRequest,
    current_user: User = Depends(get_current_user)
):
    """保存工作流到项目"""
    success = project_manager.save_workflow(project_id, request.workflow)
    
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return {"status": "success", "message": "Workflow saved"}


# 文件上传功能已迁移到 file_routes.py，支持文件夹管理
# 保留此注释以便向后兼容检查


@router.post("/{project_id}/execute")
async def execute_project_workflow(
    project_id: str,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    client_id: str = "default"
):
    """
    执行项目的工作流
    """
    project = project_manager.get_project(project_id)
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    if not project.workflow:
        raise HTTPException(status_code=400, detail="Project has no workflow")
    
    # 生成运行 ID
    run_id = str(uuid.uuid4())
    
    # 提交后台任务
    background_tasks.add_task(
        executor.execute_graph,
        prompt_id=run_id,
        client_id=client_id,
        graph_data=project.workflow,
        project_id=project_id  # 传递 project_id
    )
    
    return {
        "status": "submitted",
        "project_id": project_id,
        "run_id": run_id
    }


@router.delete("/{project_id}")
async def delete_project(
    project_id: str,
    current_user: User = Depends(get_current_user)
):
    """删除项目（危险操作）"""
    success = project_manager.delete_project(project_id)
    
    if not success:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return {"status": "success", "message": "Project deleted"}


@router.get("/{project_id}/runs/{run_id}/outputs/{filename}")
async def download_run_output(
    project_id: str,
    run_id: str,
    filename: str,
    current_user: User = Depends(get_current_user)
):
    """
    下载项目执行运行的输出文件
    """
    # 安全检查：防止路径遍历攻击
    safe_filename = os.path.basename(filename)
    if safe_filename != filename or ".." in filename:
        raise HTTPException(
            status_code=400,
            detail="Invalid filename. Path traversal attempt detected."
        )
    
    run_dir = project_manager.get_run_dir(project_id, run_id)
    file_path = os.path.join(run_dir, "outputs", safe_filename)
    
    # 验证文件路径在允许的目录内
    real_file_path = os.path.realpath(file_path)
    real_output_dir = os.path.realpath(os.path.join(run_dir, "outputs"))
    if not real_file_path.startswith(real_output_dir):
        raise HTTPException(
            status_code=403,
            detail="Access denied. Path traversal attempt detected."
        )
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    return FileResponse(
        path=file_path,
        filename=filename,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )
