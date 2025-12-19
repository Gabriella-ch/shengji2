"""
项目文件管理模型 - 支持文件夹层级结构
"""
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base
import uuid


class ProjectFolder(Base):
    """
    项目文件夹模型 - 支持多级文件夹结构
    """
    __tablename__ = "project_folders"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String, nullable=False, index=True)
    name = Column(String, nullable=False)
    parent_id = Column(String, ForeignKey("project_folders.id"), nullable=True, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    created_by = Column(String, nullable=True)  # 创建者用户ID
    
    # 自引用关系：父文件夹和子文件夹
    parent = relationship("ProjectFolder", remote_side=[id], backref="children")
    
    # 文件夹下的文件
    files = relationship("ProjectFile", back_populates="folder", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<ProjectFolder(id={self.id}, name={self.name}, project_id={self.project_id})>"


class ProjectFile(Base):
    """
    项目文件模型 - 关联到文件夹
    """
    __tablename__ = "project_files"
    
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String, nullable=False, index=True)
    folder_id = Column(String, ForeignKey("project_folders.id"), nullable=True, index=True)
    name = Column(String, nullable=False)
    original_filename = Column(String, nullable=False)
    storage_path = Column(String, nullable=False)  # 文件在磁盘上的路径
    size = Column(Integer, nullable=False)  # 文件大小（字节）
    mime_type = Column(String, nullable=True)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    uploaded_by = Column(String, nullable=True)  # 上传者用户ID
    tags = Column(String, nullable=True)  # JSON格式的标签数组
    note = Column(String, nullable=True)  # 备注
    is_deleted = Column(Boolean, default=False)  # 软删除标记
    
    # 关联到文件夹
    folder = relationship("ProjectFolder", back_populates="files")
    
    def __repr__(self):
        return f"<ProjectFile(id={self.id}, name={self.name}, project_id={self.project_id})>"

