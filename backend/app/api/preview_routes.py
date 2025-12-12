from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Dict, List, Any
import os
import pandas as pd
import pyarrow.parquet as pq
from app.core.data_manager import data_manager
from app.core.project_manager import project_manager
from app.api.auth_routes import get_current_user
from app.models.user import User

router = APIRouter(prefix="/preview", tags=["preview"], dependencies=[Depends(get_current_user)])

class DataPreviewResponse(BaseModel):
    """数据预览响应模型"""
    rows: List[Dict[str, Any]]  # 预览数据（最多 100 行）
    total_rows: int              # 总行数
    columns: List[str]           # 列名列表
    schema: Dict[str, str]       # 列名 -> 数据类型映射
    sample_values: Dict[str, List[Any]]  # 每列的示例值（用于UI筛选）


@router.get("/node/{prompt_id}/{node_id}/{output_index}", response_model=DataPreviewResponse)
async def preview_node_output(
    prompt_id: str,
    node_id: str,
    output_index: int = 0,
    current_user: User = Depends(get_current_user),
    limit: int = 100
):
    """
    预览节点输出数据
    
    参考 n8n 的 Schema Preview 功能，提供：
    - 前 N 行数据
    - 完整 Schema 信息
    - 每列的示例值（用于构建筛选器）
    
    Args:
        prompt_id: 执行任务 ID
        node_id: 节点 ID
        output_index: 输出索引（默认 0）
        limit: 返回行数限制（最大 1000）
    
    Returns:
        数据预览信息
    """
    if limit > 1000:
        limit = 1000
    
    # 构造缓存路径
    cache_path = f"cache/{prompt_id}/{node_id}_{output_index}.parquet"
    
    try:
        # 加载 DataFrame
        df = data_manager.load_intermediate(cache_path)
        
        if not isinstance(df, pd.DataFrame):
            raise HTTPException(
                status_code=400,
                detail="Output is not a DataFrame. Only DataFrame outputs can be previewed."
            )
        
        # 提取预览数据
        preview_df = df.head(limit)
        
        # 构造 Schema（列名 -> 数据类型）
        schema = {col: str(df[col].dtype) for col in df.columns}
        
        # 提取每列的示例值（用于 UI 筛选）
        sample_values = {}
        for col in df.columns:
            # 对于分类列，提取唯一值
            if df[col].dtype == 'object' or df[col].nunique() < 20:
                sample_values[col] = df[col].dropna().unique().tolist()[:10]
            else:
                # 对于数值列，提取 min/max
                sample_values[col] = [
                    float(df[col].min()) if pd.notnull(df[col].min()) else None,
                    float(df[col].max()) if pd.notnull(df[col].max()) else None
                ]
        
        return DataPreviewResponse(
            rows=preview_df.to_dict(orient="records"),
            total_rows=len(df),
            columns=df.columns.tolist(),
            schema=schema,
            sample_values=sample_values
        )
    
    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=f"No cache found for node {node_id} in prompt {prompt_id}. Please execute the workflow first."
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to load preview: {str(e)}"
        )


@router.get("/project/{project_id}/run/{run_id}/node/{node_id}/{output_index}", response_model=DataPreviewResponse)
async def preview_project_run_output(
    project_id: str,
    run_id: str,
    node_id: str,
    output_index: int = 0,
    current_user: User = Depends(get_current_user),
    limit: int = 100
):
    """
    预览项目执行运行的节点输出
    
    Args:
        project_id: 项目 ID
        run_id: 运行 ID
        node_id: 节点 ID
        output_index: 输出索引
        limit: 返回行数限制
    
    Returns:
        数据预览信息
    """
    if limit > 1000:
        limit = 1000
    
    # 使用 project_manager 获取运行目录
    from app.core.project_manager import project_manager
    run_dir = project_manager.get_run_dir(project_id, run_id)
    cache_path = f"{run_dir}/cache/{node_id}_{output_index}.parquet"
    
    try:
        df = pd.read_parquet(cache_path)
        
        if not isinstance(df, pd.DataFrame):
            raise HTTPException(
                status_code=400,
                detail="Output is not a DataFrame"
            )
        
        preview_df = df.head(limit)
        schema = {col: str(df[col].dtype) for col in df.columns}
        
        sample_values = {}
        for col in df.columns:
            if df[col].dtype == 'object' or df[col].nunique() < 20:
                sample_values[col] = df[col].dropna().unique().tolist()[:10]
            else:
                sample_values[col] = [
                    float(df[col].min()) if pd.notnull(df[col].min()) else None,
                    float(df[col].max()) if pd.notnull(df[col].max()) else None
                ]
        
        return DataPreviewResponse(
            rows=preview_df.to_dict(orient="records"),
            total_rows=len(df),
            columns=df.columns.tolist(),
            schema=schema,
            sample_values=sample_values
        )
    
    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=f"No output found for node {node_id} in run {run_id}"
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to load preview: {str(e)}"
        )
