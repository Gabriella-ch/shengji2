# 审计数智析 v2 - 节点开发指南

> **文档状态**: **Production Guidelines** (Updated: 2025-12-11)  
> **Phase 5 Complete**: All business nodes implemented ✅  
> **已实现节点**: 
> - ExcelLoader, ExcelColumnValidator, AuditCheckNode (Phase 1-4)
> - PythonScriptNode (Phase 5.2) 
> - QuickPlotNode, DataFrameToTableNode (Phase 5.3)
> 
> **待开发**: AIAnalysisNode (Future enhancement)

本文档指导开发者如何在“审计数智析 v2”项目中创建新的自定义节点。本项目采用 **Python 后端驱动** 的架构，绝大部分节点逻辑仅需在后端编写。

## 1. 架构概览

一个完整的节点开发流程如下：
1.  **后端实现 (Backend)**: 在 Python 中定义输入参数、执行逻辑和返回类型。
2.  **前端加载 (Frontend)**: 前端自动扫描后端注册的节点，生成默认 UI。
3.  **UI 定制 (UI Customization, Optional)**: 如需特殊交互（如文件上传框、图表展示），可在前端扩展。

---

## 2. 步骤一：后端实现 (Python)

在 `backend/app/nodes/` 目录下（或新建子模块）创建 Python 文件。

**示例文件**: `backend/app/nodes/custom_nodes.py`

```python
import pandas as pd
from app.core.registry import register_node

@register_node(
    name="MyCustomNode",
    display_name="我的自定义节点",
    category="自定义"
)
class MyCustomNode:
    """
    这是一个示例节点，用于演示如何处理 DataFrame。
    """
    
    # 定义输入参数
    INPUT_TYPES = {
        "required": {
            "data_input": ("DataFrame",),  # 接收上游 DataFrame
            "threshold": ("FLOAT", {"default": 0.5, "min": 0.0, "max": 1.0}),
            "mode": (["strict", "loose"],), # 下拉菜单
        }
    }

    # 定义输出类型
    RETURN_TYPES = ("DataFrame", "STRING")
    RETURN_NAMES = ("filtered_data", "summary")

    # 执行逻辑
    def execute(self, data_input: pd.DataFrame, threshold: float, mode: str):
        print(f"[MyCustomNode] Processing with threshold={threshold}, mode={mode}")
        
        # 业务逻辑
        filtered_df = data_input[data_input['amount'] > threshold]
        summary = f"Filtered {len(filtered_df)} rows."

        # 返回结果 (Tuple)
        return (filtered_df, summary)
```

**关键点**:
*   使用 `@register_node` 装饰器注册元数据。
*   `INPUT_TYPES` 字典定义输入控件（参考 ComfyUI 规范）。
*   `execute` 方法参数名必须与 `INPUT_TYPES` 中的 key 一致。

---

## 3. 步骤二：验证与调试

1.  **重启后端**: Python 代码修改后通常需要重启后端服务 (除非使用了 auto-reload)。
2.  **刷新前端**: 刷新浏览器，前端会调用 `/object_info` 重新拉取最新的节点定义。
3.  **拖拽测试**: 在“自定义”分类下找到你的节点，拖入画布。
4.  **查看日志**: 后端控制台会打印 `execute` 方法中的 `print` 内容；前端控制台会显示 WebSocket 推送的进度。

---

## 4. 步骤三：前端 UI 定制 (可选)

如果你对默认生成的节点外观不满意（例如需要显示动态图表），可以在前端进行扩展。

**文件位置**: `src/nodes/custom/MyCustomNode.ts` (需手动创建)

```typescript
import { BaseNode } from '@/nodes/BaseNode';
import { nodeRegistry } from '@/core/registry/NodeRegistry';

// 1. 继承 BaseNode 重写 draw 方法
export class MyVisualNode extends BaseNode {
  draw(ctx: CanvasRenderingContext2D) {
    // 调用父类绘制背景和标题
    // 自定义绘制逻辑...
    ctx.fillStyle = '#ff0000';
    ctx.fillText("Custom UI", this.position.x + 10, this.position.y + 50);
  }
}

// 2. 注册 UI 类映射 (注意：此处仅注册 UI 行为，不需要定义 inputs/outputs，因为会从后端合并)
// 目前系统默认使用 BaseNode，如需特定类，需在 CanvasEngine 加载时进行映射 (TODO: 实现 ClassMap)
```

*注*: 当前阶段，推荐优先使用默认 UI，将精力集中在后端逻辑上。

---

## 5. 数据流转规范

*   **DataFrame**: 节点间传递 `pd.DataFrame` 时，后端会自动将其序列化为 `Parquet` 缓存文件，下游节点读取时自动反序列化。开发者无需手动处理文件读写。
*   **File**: 如果输出是文件（如 Excel 导出），请返回文件的相对路径（相对于 `backend/output/`），前端会自动生成下载链接。

---

## 6. 实战示例：Visualization Node (Phase 5.3)

### QuickPlotNode - 数据可视化节点

**功能**: 从 DataFrame 生成 ECharts 配置 JSON，支持 5 种图表类型。

**文件**: `backend/app/nodes/viz_nodes.py`

```python
import json
import pandas as pd
from typing import Tuple

class QuickPlotNode:
    """
    Generate interactive charts from DataFrame data.
    Outputs ECharts option JSON for frontend rendering.
    """
    
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "dataframe": ("DATAFRAME",),
                "chart_type": (["line", "bar", "pie", "scatter", "area"],),
                "x_column": ("STRING", {"default": ""}),
                "y_column": ("STRING", {"default": ""}),
            },
            "optional": {
                "title": ("STRING", {"default": "Chart"}),
                "legend_show": ("BOOLEAN", {"default": True}),
            }
        }
    
    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("echarts_option",)
    FUNCTION = "generate_chart"
    CATEGORY = "visualization"
    
    MAX_DATA_POINTS = 1000  # Performance optimization
    
    def generate_chart(
        self,
        dataframe: pd.DataFrame,
        chart_type: str,
        x_column: str,
        y_column: str,
        title: str = "Chart",
        legend_show: bool = True
    ) -> Tuple[str]:
        """
        Generate ECharts configuration from DataFrame.
        
        Returns:
            Tuple[str]: JSON string of ECharts option
        """
        try:
            # Validation
            if dataframe.empty:
                raise ValueError("DataFrame is empty")
            
            if x_column not in dataframe.columns:
                raise ValueError(f"Column '{x_column}' not found")
            
            # Auto-sampling for large datasets
            df_sampled = self._sample_dataframe(dataframe)
            if len(df_sampled) < len(dataframe):
                title += f" (Sampled {len(df_sampled)}/{len(dataframe)} points)"
            
            # Generate chart based on type
            if chart_type == "line" or chart_type == "bar":
                option = self._generate_basic_chart(
                    df_sampled, chart_type, x_column, y_column, title, legend_show
                )
            elif chart_type == "pie":
                option = self._generate_pie_chart(
                    df_sampled, x_column, y_column, title, legend_show
                )
            elif chart_type == "scatter":
                option = self._generate_scatter_chart(
                    df_sampled, x_column, y_column, title, legend_show
                )
            elif chart_type == "area":
                option = self._generate_area_chart(
                    df_sampled, x_column, y_column, title, legend_show
                )
            
            # Return JSON string
            return (json.dumps(option, ensure_ascii=False),)
            
        except Exception as e:
            # Return error as chart graphic text
            error_option = {
                "title": {"text": "Chart Generation Error", "left": "center"},
                "graphic": {
                    "type": "text",
                    "left": "center",
                    "top": "middle",
                    "style": {"text": f"Error: {str(e)}", "fontSize": 16}
                }
            }
            return (json.dumps(error_option),)
    
    def _sample_dataframe(self, df: pd.DataFrame) -> pd.DataFrame:
        """Systematic sampling for large datasets"""
        if len(df) <= self.MAX_DATA_POINTS:
            return df
        step = len(df) // self.MAX_DATA_POINTS
        return df.iloc[::step].reset_index(drop=True)
    
    def _generate_basic_chart(self, df, chart_type, x_col, y_col, title, legend_show):
        """Generate line or bar chart"""
        return {
            "title": {"text": title, "left": "center"},
            "tooltip": {"trigger": "axis"},
            "xAxis": {"type": "category", "data": df[x_col].tolist()},
            "yAxis": {"type": "value"},
            "series": [{
                "name": y_col,
                "type": chart_type,
                "data": df[y_col].tolist(),
                "smooth": chart_type == "line"
            }]
        }
    
    # ... other chart generation methods

# Register node
NODE_CLASS_MAPPINGS = {
    "QuickPlotNode": QuickPlotNode
}
```

**关键特性**:
1. **性能优化**: 自动对大数据集（> 1000 行）进行采样
2. **类型验证**: 提前验证数值类型列
3. **错误处理**: 友好的错误提示（显示在图表中）
4. **灵活输出**: 返回 ECharts JSON 字符串，前端直接渲染

**使用方式**:
```python
# 在工作流中连接
[ExcelLoader] → [QuickPlotNode] → [ChartViewer (Frontend)]
```

**测试**:
```bash
cd backend
python test_viz_nodes.py  # 运行 7 个测试用例
```

---

## 7. 总结

**开发流程**:
1. 在 `backend/app/nodes/` 创建 Python 类
2. 定义 `INPUT_TYPES`, `RETURN_TYPES`, `FUNCTION`
3. 实现主执行方法（如 `execute` 或 `generate_chart`）
4. 在 `__init__.py` 中注册节点模块
5. 重启后端，前端自动加载

**最佳实践**:
- ✅ 使用 `try-except` 处理错误
- ✅ 添加输入验证
- ✅ 返回 Tuple 类型
- ✅ 使用 `print()` 输出调试信息
- ✅ 为复杂节点编写测试文件

**参考资源**:
- 完整示例: `backend/app/nodes/viz_nodes.py`
- 测试套件: `backend/test_viz_nodes.py`
- 用户文档: `NODE_USER_GUIDE.md`
