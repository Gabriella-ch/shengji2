import os
import pandas as pd
import uuid
from typing import Any

class DataManager:
    """
    负责数据的序列化与缓存管理 (Parquet/Arrow)
    """
    def __init__(self, cache_dir="cache"):
        self.cache_dir = cache_dir
        os.makedirs(self.cache_dir, exist_ok=True)

    def save_intermediate(
        self, 
        prompt_id: str, 
        node_id: str, 
        data: Any, 
        slot_index: int = 0,
        custom_cache_dir: str = None
    ) -> str:
        """
        缓存中间结果，如果是 DataFrame 则存为 Parquet
        返回: 缓存路径 或 原始数据的引用(如果无需缓存)
        """
        if isinstance(data, pd.DataFrame):
            # 使用自定义缓存目录（项目化执行）或默认缓存目录（临时执行）
            if custom_cache_dir:
                cache_dir = custom_cache_dir
            else:
                cache_dir = os.path.join(self.cache_dir, prompt_id)
            
            os.makedirs(cache_dir, exist_ok=True)
            
            filename = f"{node_id}_{slot_index}.parquet"
            filepath = os.path.join(cache_dir, filename)
            
            # 使用 PyArrow 引擎写入 Parquet
            data.to_parquet(filepath, engine='pyarrow', index=False)
            print(f"[DataManager] Cached DataFrame to {filepath} (Shape: {data.shape})")
            return filepath
        
        # 其他类型暂不缓存到磁盘 (或者可以使用 pickle/json)
        return data

    def load_intermediate(self, filepath_or_data: Any) -> Any:
        """
        读取中间结果
        """
        if isinstance(filepath_or_data, str) and filepath_or_data.endswith(".parquet"):
            if os.path.exists(filepath_or_data):
                print(f"[DataManager] Loading DataFrame from {filepath_or_data}")
                return pd.read_parquet(filepath_or_data, engine='pyarrow')
            
        return filepath_or_data

    def cleanup(self, prompt_id: str):
        """
        清理指定任务的缓存
        """
        prompt_dir = os.path.join(self.cache_dir, prompt_id)
        if os.path.exists(prompt_dir):
            import shutil
            shutil.rmtree(prompt_dir)
            print(f"[DataManager] Cleaned up cache for {prompt_id}")

data_manager = DataManager()
