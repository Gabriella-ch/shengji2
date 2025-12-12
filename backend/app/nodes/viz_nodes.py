"""
Visualization Nodes - Generate interactive charts from DataFrames
Uses ECharts JSON configuration format for frontend rendering

Performance optimizations:
- Automatic data sampling for large datasets (> 1000 rows)
- Type validation for numeric columns
- Efficient data conversion with numpy
"""

import json
import pandas as pd
import numpy as np
from typing import Tuple, Any, Dict, List


class QuickPlotNode:
    """
    Generate interactive charts from DataFrame data.
    Outputs ECharts option JSON for frontend rendering with vue-echarts.
    
    Supported chart types:
    - line: Line chart (time series, trends)
    - bar: Bar chart (comparisons)
    - pie: Pie chart (proportions)
    - scatter: Scatter plot (correlations)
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
    
    # Performance settings
    MAX_DATA_POINTS = 1000  # Auto-sample if dataset larger than this
    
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
        Generate ECharts configuration JSON from DataFrame.
        
        Args:
            dataframe: Input pandas DataFrame
            chart_type: Type of chart (line, bar, pie, scatter, area)
            x_column: Column name for X-axis (category or independent variable)
            y_column: Column name for Y-axis (value or dependent variable)
            title: Chart title
            legend_show: Whether to show legend
            
        Returns:
            Tuple containing JSON string of ECharts option
        """
        try:
            # Validate inputs
            if dataframe.empty:
                raise ValueError("DataFrame is empty")
            
            if not x_column or x_column not in dataframe.columns:
                raise ValueError(f"X column '{x_column}' not found in DataFrame. Available columns: {list(dataframe.columns)}")
            
            if not y_column or y_column not in dataframe.columns:
                raise ValueError(f"Y column '{y_column}' not found in DataFrame. Available columns: {list(dataframe.columns)}")
            
            # Validate numeric columns for specific chart types
            if chart_type in ["pie", "scatter"]:
                self._validate_numeric_column(dataframe, y_column, chart_type)
                if chart_type == "scatter":
                    self._validate_numeric_column(dataframe, x_column, chart_type)
            
            # Sample large datasets for performance
            df_sampled = self._sample_dataframe(dataframe)
            if len(df_sampled) < len(dataframe):
                title += f" (Sampled {len(df_sampled)}/{len(dataframe)} points)"
            
            # Generate chart based on type (use sampled data)
            if chart_type == "pie":
                option = self._generate_pie_chart(df_sampled, x_column, y_column, title, legend_show)
            elif chart_type == "scatter":
                option = self._generate_scatter_chart(df_sampled, x_column, y_column, title, legend_show)
            elif chart_type == "area":
                option = self._generate_area_chart(df_sampled, x_column, y_column, title, legend_show)
            else:  # line or bar
                option = self._generate_basic_chart(df_sampled, chart_type, x_column, y_column, title, legend_show)
            
            # Convert to JSON string
            option_json = json.dumps(option, ensure_ascii=False, indent=2)
            
            return (option_json,)
            
        except Exception as e:
            # Return error message in chart format
            error_option = {
                "title": {"text": "Chart Generation Error", "left": "center"},
                "graphic": {
                    "type": "text",
                    "left": "center",
                    "top": "middle",
                    "style": {
                        "text": f"Error: {str(e)}",
                        "fontSize": 16,
                        "fill": "#e74c3c"
                    }
                }
            }
            return (json.dumps(error_option),)
    
    def _sample_dataframe(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Sample large datasets for better performance.
        Uses systematic sampling to maintain distribution.
        """
        if len(df) <= self.MAX_DATA_POINTS:
            return df
        
        # Systematic sampling
        step = len(df) // self.MAX_DATA_POINTS
        return df.iloc[::step].reset_index(drop=True)
    
    def _validate_numeric_column(self, df: pd.DataFrame, col: str, chart_type: str) -> None:
        """
        Validate that numeric columns contain valid numbers for charting.
        Raises ValueError with helpful message if validation fails.
        """
        # Pie charts need numeric values column
        if chart_type == "pie":
            if col not in df.columns:
                raise ValueError(f"Column '{col}' not found")
            if not pd.api.types.is_numeric_dtype(df[col]):
                raise ValueError(f"Pie chart requires numeric values. Column '{col}' is {df[col].dtype}")
        
        # Scatter plots need numeric on both axes
        elif chart_type == "scatter":
            if col not in df.columns:
                raise ValueError(f"Column '{col}' not found")
            if not pd.api.types.is_numeric_dtype(df[col]):
                raise ValueError(f"Scatter plot requires numeric data. Column '{col}' is {df[col].dtype}")
    
    def _generate_basic_chart(
        self,
        df: pd.DataFrame,
        chart_type: str,
        x_col: str,
        y_col: str,
        title: str,
        legend_show: bool
    ) -> dict:
        """Generate line or bar chart configuration."""
        # Extract data
        x_data = df[x_col].tolist()
        y_data = df[y_col].tolist()
        
        option = {
            "title": {
                "text": title,
                "left": "center"
            },
            "tooltip": {
                "trigger": "axis",
                "axisPointer": {
                    "type": "shadow" if chart_type == "bar" else "line"
                }
            },
            "legend": {
                "show": legend_show,
                "top": "bottom"
            },
            "xAxis": {
                "type": "category",
                "data": x_data,
                "name": x_col
            },
            "yAxis": {
                "type": "value",
                "name": y_col
            },
            "series": [{
                "name": y_col,
                "type": chart_type,
                "data": y_data,
                "smooth": True if chart_type == "line" else False,
                "emphasis": {
                    "focus": "series"
                }
            }]
        }
        
        return option
    
    def _generate_area_chart(
        self,
        df: pd.DataFrame,
        x_col: str,
        y_col: str,
        title: str,
        legend_show: bool
    ) -> dict:
        """Generate area chart (line chart with filled area)."""
        option = self._generate_basic_chart(df, "line", x_col, y_col, title, legend_show)
        # Add area fill
        option["series"][0]["areaStyle"] = {}
        return option
    
    def _generate_pie_chart(
        self,
        df: pd.DataFrame,
        name_col: str,
        value_col: str,
        title: str,
        legend_show: bool
    ) -> dict:
        """Generate pie chart configuration."""
        # Prepare data in [{name: x, value: y}] format
        data = [
            {"name": str(name), "value": float(value)}
            for name, value in zip(df[name_col], df[value_col])
        ]
        
        option = {
            "title": {
                "text": title,
                "left": "center"
            },
            "tooltip": {
                "trigger": "item",
                "formatter": "{a} <br/>{b}: {c} ({d}%)"
            },
            "legend": {
                "show": legend_show,
                "orient": "vertical",
                "left": "left"
            },
            "series": [{
                "name": value_col,
                "type": "pie",
                "radius": "50%",
                "data": data,
                "emphasis": {
                    "itemStyle": {
                        "shadowBlur": 10,
                        "shadowOffsetX": 0,
                        "shadowColor": "rgba(0, 0, 0, 0.5)"
                    }
                }
            }]
        }
        
        return option
    
    def _generate_scatter_chart(
        self,
        df: pd.DataFrame,
        x_col: str,
        y_col: str,
        title: str,
        legend_show: bool
    ) -> dict:
        """Generate scatter plot configuration."""
        # Prepare data in [[x, y]] format
        data = [[float(x), float(y)] for x, y in zip(df[x_col], df[y_col])]
        
        option = {
            "title": {
                "text": title,
                "left": "center"
            },
            "tooltip": {
                "trigger": "item",
                "formatter": f"{x_col}: {{c[0]}}<br/>{y_col}: {{c[1]}}"
            },
            "legend": {
                "show": legend_show,
                "top": "bottom"
            },
            "xAxis": {
                "type": "value",
                "name": x_col,
                "splitLine": {
                    "lineStyle": {
                        "type": "dashed"
                    }
                }
            },
            "yAxis": {
                "type": "value",
                "name": y_col,
                "splitLine": {
                    "lineStyle": {
                        "type": "dashed"
                    }
                }
            },
            "series": [{
                "name": f"{x_col} vs {y_col}",
                "type": "scatter",
                "symbolSize": 8,
                "data": data,
                "emphasis": {
                    "focus": "series"
                }
            }]
        }
        
        return option


class DataFrameToTableNode:
    """
    Convert DataFrame to HTML table for display.
    Useful for previewing data before visualization.
    """
    
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "dataframe": ("DATAFRAME",),
            },
            "optional": {
                "max_rows": ("INT", {"default": 10, "min": 1, "max": 1000}),
                "include_index": ("BOOLEAN", {"default": False}),
            }
        }
    
    RETURN_TYPES = ("STRING",)
    RETURN_NAMES = ("html_table",)
    FUNCTION = "convert_to_table"
    CATEGORY = "visualization"
    
    def convert_to_table(
        self,
        dataframe: pd.DataFrame,
        max_rows: int = 10,
        include_index: bool = False
    ) -> Tuple[str]:
        """
        Convert DataFrame to HTML table string.
        
        Args:
            dataframe: Input pandas DataFrame
            max_rows: Maximum number of rows to display
            include_index: Whether to include DataFrame index
            
        Returns:
            Tuple containing HTML table string
        """
        try:
            # Limit rows
            df_display = dataframe.head(max_rows)
            
            # Convert to HTML with styling
            html = df_display.to_html(
                index=include_index,
                classes="table table-striped table-bordered",
                border=0
            )
            
            # Add row count info if truncated
            if len(dataframe) > max_rows:
                html += f'<p class="text-muted">Showing {max_rows} of {len(dataframe)} rows</p>'
            
            return (html,)
            
        except Exception as e:
            error_html = f'<div class="alert alert-danger">Error: {str(e)}</div>'
            return (error_html,)


# Node registration mapping
NODE_CLASS_MAPPINGS = {
    "QuickPlotNode": QuickPlotNode,
    "DataFrameToTableNode": DataFrameToTableNode,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "QuickPlotNode": "📊 Quick Plot",
    "DataFrameToTableNode": "📋 DataFrame to Table",
}
