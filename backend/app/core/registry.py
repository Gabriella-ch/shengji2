import importlib
import os
import inspect

class NodeRegistry:
    def __init__(self):
        self.node_mappings = {}
        self.node_display_names = {}

    def register_nodes_from_module(self, module_name):
        """
        从指定模块中加载 NODE_CLASS_MAPPINGS
        """
        try:
            module = importlib.import_module(module_name)
            if hasattr(module, "NODE_CLASS_MAPPINGS"):
                self.node_mappings.update(module.NODE_CLASS_MAPPINGS)
            if hasattr(module, "NODE_DISPLAY_NAME_MAPPINGS"):
                self.node_display_names.update(module.NODE_DISPLAY_NAME_MAPPINGS)
        except ImportError as e:
            print(f"Failed to load module {module_name}: {e}")

    def get_all_definitions(self):
        """
        将所有注册节点转换为 ComfyUI 标准的 ObjectInfo JSON
        """
        definitions = {}
        for name, node_cls in self.node_mappings.items():
            if hasattr(node_cls, "INPUT_TYPES"):
                input_config = node_cls.INPUT_TYPES()
                
                # 构建输出定义
                outputs = []
                if hasattr(node_cls, "RETURN_TYPES"):
                    for idx, type_name in enumerate(node_cls.RETURN_TYPES):
                        out_name = node_cls.RETURN_NAMES[idx] if hasattr(node_cls, "RETURN_NAMES") else f"output_{idx}"
                        outputs.append({"name": out_name, "type": type_name})

                definitions[name] = {
                    "input": input_config, # ComfyUI 协议中使用 'input' 而非 'inputs'
                    "output": node_cls.RETURN_TYPES if hasattr(node_cls, "RETURN_TYPES") else [],
                    "output_name": node_cls.RETURN_NAMES if hasattr(node_cls, "RETURN_NAMES") else [],
                    "name": name,
                    "display_name": self.node_display_names.get(name, name),
                    "description": node_cls.__doc__.strip() if node_cls.__doc__ else "",
                    "category": getattr(node_cls, "CATEGORY", "Uncategorized"),
                }
        return definitions

# 单例实例
node_registry = NodeRegistry()

# 自动扫描 nodes 目录 (暂硬编码，后续改为自动)
# 暂时创建一个空的 __init__.py 让 Python 识别包
