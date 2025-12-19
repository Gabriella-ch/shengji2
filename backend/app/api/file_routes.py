"""
项目文件管理API - 支持文件夹层级结构
"""
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Form
from fastapi.responses import FileResponse
from typing import List, Optional
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import and_
import os
import uuid
import json
from datetime import datetime

from app.core.database import get_db
from app.models.project_file import ProjectFolder, ProjectFile
from app.api.auth_routes import get_current_user
from app.models.user import User
from app.core.project_manager import project_manager
from app.core.config import settings

router = APIRouter(prefix="/projects/{project_id}/files", tags=["files"])


# ============ Pydantic Schemas ============

class FolderCreate(BaseModel):
    name: str
    parent_id: Optional[str] = None


class FolderResponse(BaseModel):
    id: str
    name: str
    parent_id: Optional[str]
    project_id: str
    created_at: str
    file_count: int = 0
    children: List['FolderResponse'] = []
    
    class Config:
        from_attributes = True


class FileResponse(BaseModel):
    id: str
    name: str
    original_filename: str
    folder_id: Optional[str]
    size: int
    mime_type: Optional[str]
    uploaded_at: str
    tags: List[str] = []
    note: Optional[str]
    
    class Config:
        from_attributes = True


FolderResponse.model_rebuild()


# ============ 文件夹管理 ============

@router.post("/folders", response_model=FolderResponse)
async def create_folder(
    project_id: str,
    folder: FolderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """创建文件夹"""
    # 验证项目存在
    proj = project_manager.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # 如果指定了父文件夹，验证父文件夹存在且属于同一项目
    if folder.parent_id:
        parent = db.query(ProjectFolder).filter(
            and_(
                ProjectFolder.id == folder.parent_id,
                ProjectFolder.project_id == project_id
            )
        ).first()
        if not parent:
            raise HTTPException(status_code=404, detail="Parent folder not found")
    
    # 检查同名文件夹是否已存在
    existing = db.query(ProjectFolder).filter(
        and_(
            ProjectFolder.project_id == project_id,
            ProjectFolder.parent_id == folder.parent_id,
            ProjectFolder.name == folder.name
        )
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Folder with same name already exists")
    
    # 创建文件夹
    new_folder = ProjectFolder(
        project_id=project_id,
        name=folder.name,
        parent_id=folder.parent_id,
        created_by=current_user.id
    )
    db.add(new_folder)
    db.commit()
    db.refresh(new_folder)
    
    return FolderResponse(
        id=new_folder.id,
        name=new_folder.name,
        parent_id=new_folder.parent_id,
        project_id=new_folder.project_id,
        created_at=new_folder.created_at.isoformat(),
        file_count=0,
        children=[]
    )


@router.get("/folders", response_model=List[FolderResponse])
async def list_folders(
    project_id: str,
    parent_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """列出文件夹（树形结构）"""
    proj = project_manager.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # 获取指定父文件夹下的直接子文件夹
    folders = db.query(ProjectFolder).filter(
        and_(
            ProjectFolder.project_id == project_id,
            ProjectFolder.parent_id == parent_id
        )
    ).all()
    
    result = []
    for folder in folders:
        # 统计文件夹下的文件数
        file_count = db.query(ProjectFile).filter(
            and_(
                ProjectFile.folder_id == folder.id,
                ProjectFile.is_deleted == False
            )
        ).count()
        
        # 递归获取子文件夹
        children = _get_folder_tree(db, project_id, folder.id)
        
        result.append(FolderResponse(
            id=folder.id,
            name=folder.name,
            parent_id=folder.parent_id,
            project_id=folder.project_id,
            created_at=folder.created_at.isoformat(),
            file_count=file_count,
            children=children
        ))
    
    return result


def _get_folder_tree(db: Session, project_id: str, parent_id: str) -> List[FolderResponse]:
    """递归获取文件夹树"""
    folders = db.query(ProjectFolder).filter(
        and_(
            ProjectFolder.project_id == project_id,
            ProjectFolder.parent_id == parent_id
        )
    ).all()
    
    result = []
    for folder in folders:
        file_count = db.query(ProjectFile).filter(
            and_(
                ProjectFile.folder_id == folder.id,
                ProjectFile.is_deleted == False
            )
        ).count()
        
        children = _get_folder_tree(db, project_id, folder.id)
        
        result.append(FolderResponse(
            id=folder.id,
            name=folder.name,
            parent_id=folder.parent_id,
            project_id=folder.project_id,
            created_at=folder.created_at.isoformat(),
            file_count=file_count,
            children=children
        ))
    
    return result


@router.put("/folders/{folder_id}")
async def rename_folder(
    project_id: str,
    folder_id: str,
    folder: FolderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """重命名文件夹"""
    folder_obj = db.query(ProjectFolder).filter(
        and_(
            ProjectFolder.id == folder_id,
            ProjectFolder.project_id == project_id
        )
    ).first()
    
    if not folder_obj:
        raise HTTPException(status_code=404, detail="Folder not found")
    
    # 检查同名文件夹是否已存在（在同一父文件夹下）
    existing = db.query(ProjectFolder).filter(
        and_(
            ProjectFolder.project_id == project_id,
            ProjectFolder.parent_id == folder_obj.parent_id,
            ProjectFolder.name == folder.name,
            ProjectFolder.id != folder_id
        )
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Folder with same name already exists")
    
    # 更新文件夹名称
    folder_obj.name = folder.name
    db.commit()
    db.refresh(folder_obj)
    
    return FolderResponse(
        id=folder_obj.id,
        name=folder_obj.name,
        parent_id=folder_obj.parent_id,
        project_id=folder_obj.project_id,
        created_at=folder_obj.created_at.isoformat(),
        file_count=len(folder_obj.files),
        children=[]
    )


@router.delete("/folders/{folder_id}")
async def delete_folder(
    project_id: str,
    folder_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """删除文件夹（递归删除所有子文件夹和文件）"""
    folder = db.query(ProjectFolder).filter(
        and_(
            ProjectFolder.id == folder_id,
            ProjectFolder.project_id == project_id
        )
    ).first()
    
    if not folder:
        raise HTTPException(status_code=404, detail="Folder not found")
    
    # 递归删除子文件夹和文件
    _delete_folder_recursive(db, folder_id, project_id)
    
    db.delete(folder)
    db.commit()
    
    return {"status": "success", "message": "Folder deleted"}


def _delete_folder_recursive(db: Session, folder_id: str, project_id: str):
    """递归删除文件夹及其内容"""
    # 删除文件夹下的所有文件
    files = db.query(ProjectFile).filter(
        and_(
            ProjectFile.folder_id == folder_id,
            ProjectFile.is_deleted == False
        )
    ).all()
    
    for file in files:
        # 物理删除文件
        if os.path.exists(file.storage_path):
            try:
                os.remove(file.storage_path)
            except Exception:
                pass
        db.delete(file)
    
    # 递归删除子文件夹
    children = db.query(ProjectFolder).filter(
        and_(
            ProjectFolder.parent_id == folder_id,
            ProjectFolder.project_id == project_id
        )
    ).all()
    
    for child in children:
        _delete_folder_recursive(db, child.id, project_id)
        db.delete(child)


# ============ 文件管理 ============

@router.post("/upload", response_model=FileResponse)
async def upload_file(
    project_id: str,
    file: UploadFile = File(...),
    folder_id: Optional[str] = Form(None),
    note: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),  # JSON字符串数组
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """上传文件到项目（可指定文件夹）"""
    proj = project_manager.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # 如果指定了文件夹，验证文件夹存在
    if folder_id:
        folder = db.query(ProjectFolder).filter(
            and_(
                ProjectFolder.id == folder_id,
                ProjectFolder.project_id == project_id
            )
        ).first()
        if not folder:
            raise HTTPException(status_code=404, detail="Folder not found")
    
    # 保存文件到项目数据目录
    data_dir = project_manager.get_data_dir(project_id)
    if folder_id:
        # 在文件夹下创建子目录
        folder_dir = os.path.join(data_dir, folder_id)
        os.makedirs(folder_dir, exist_ok=True)
        save_dir = folder_dir
    else:
        save_dir = data_dir
    
    # 生成安全的文件名
    safe_filename = f"{uuid.uuid4()}_{file.filename}"
    file_path = os.path.join(save_dir, safe_filename)
    
    # 保存文件
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)
    
    # 解析标签
    tag_list = []
    if tags:
        try:
            tag_list = json.loads(tags)
        except:
            pass
    
    # 保存文件记录到数据库
    db_file = ProjectFile(
        project_id=project_id,
        folder_id=folder_id,
        name=file.filename,
        original_filename=file.filename,
        storage_path=file_path,
        size=len(content),
        mime_type=file.content_type,
        uploaded_by=current_user.id,
        tags=json.dumps(tag_list) if tag_list else None,
        note=note
    )
    db.add(db_file)
    db.commit()
    db.refresh(db_file)
    
    return FileResponse(
        id=db_file.id,
        name=db_file.name,
        original_filename=db_file.original_filename,
        folder_id=db_file.folder_id,
        size=db_file.size,
        mime_type=db_file.mime_type,
        uploaded_at=db_file.uploaded_at.isoformat(),
        tags=tag_list,
        note=db_file.note
    )


@router.get("", response_model=List[FileResponse])
async def list_files(
    project_id: str,
    folder_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """列出文件（可指定文件夹）"""
    proj = project_manager.get_project(project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found")
    
    query = db.query(ProjectFile).filter(
        and_(
            ProjectFile.project_id == project_id,
            ProjectFile.is_deleted == False
        )
    )
    
    if folder_id:
        query = query.filter(ProjectFile.folder_id == folder_id)
    else:
        query = query.filter(ProjectFile.folder_id.is_(None))
    
    files = query.all()
    
    result = []
    for file in files:
        tag_list = []
        if file.tags:
            try:
                tag_list = json.loads(file.tags)
            except:
                pass
        
        result.append(FileResponse(
            id=file.id,
            name=file.name,
            original_filename=file.original_filename,
            folder_id=file.folder_id,
            size=file.size,
            mime_type=file.mime_type,
            uploaded_at=file.uploaded_at.isoformat(),
            tags=tag_list,
            note=file.note
        ))
    
    return result


@router.get("/{file_id}/download")
async def download_file(
    project_id: str,
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """下载文件"""
    file = db.query(ProjectFile).filter(
        and_(
            ProjectFile.id == file_id,
            ProjectFile.project_id == project_id,
            ProjectFile.is_deleted == False
        )
    ).first()
    
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    
    if not os.path.exists(file.storage_path):
        raise HTTPException(status_code=404, detail="File not found on disk")
    
    return FileResponse(
        path=file.storage_path,
        filename=file.original_filename,
        media_type=file.mime_type or "application/octet-stream"
    )


@router.delete("/{file_id}")
async def delete_file(
    project_id: str,
    file_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """删除文件（软删除）"""
    file = db.query(ProjectFile).filter(
        and_(
            ProjectFile.id == file_id,
            ProjectFile.project_id == project_id
        )
    ).first()
    
    if not file:
        raise HTTPException(status_code=404, detail="File not found")
    
    # 软删除
    file.is_deleted = True
    db.commit()
    
    # 可选：物理删除文件
    if os.path.exists(file.storage_path):
        try:
            os.remove(file.storage_path)
        except Exception:
            pass
    
    return {"status": "success", "message": "File deleted"}

