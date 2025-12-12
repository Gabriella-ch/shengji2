import pandas as pd
import os

class ExcelLoader:
    """
    加载 Excel 文件为 DataFrame
    """
    @classmethod
    def INPUT_TYPES(s):
        return {
            "required": {
                "file_path": ("STRING", {"default": "input/data.xlsx"}),
            }
        }

    RETURN_TYPES = ("DATAFRAME",)
    RETURN_NAMES = ("dataframe",)
    FUNCTION = "load_excel"
    CATEGORY = "输入/文件"

    def load_excel(self, file_path):
        print(f"Loading Excel from: {file_path}")
        
        # 简单防路径穿越 (POC)
        base_dir = os.getcwd()
        full_path = os.path.join(base_dir, file_path)
        
        if not os.path.exists(full_path):
            # 尝试在 input 目录下查找
            input_path = os.path.join(base_dir, "input", file_path)
            if os.path.exists(input_path):
                full_path = input_path
            else:
                raise FileNotFoundError(f"File not found: {file_path}")

        df = pd.read_excel(full_path)
        print(f"Loaded DataFrame shape: {df.shape}")
        return (df,)

NODE_CLASS_MAPPINGS = {
    "ExcelLoader": ExcelLoader
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "ExcelLoader": "Excel加载器"
}
