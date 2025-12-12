class AuditCheckNode:
    """
    一个简单的审计金额校验节点
    """
    @classmethod
    def INPUT_TYPES(s):
        return {
            "required": {
                "amount": ("FLOAT", {"default": 0.0, "min": 0.0, "max": 1000000.0}),
                "threshold": ("FLOAT", {"default": 1000.0}),
            }
        }

    RETURN_TYPES = ("BOOLEAN", "STRING")
    RETURN_NAMES = ("is_valid", "message")
    FUNCTION = "check"
    CATEGORY = "审计/基础"

    def check(self, amount, threshold):
        print(f"Executing AuditCheckNode: amount={amount}, threshold={threshold}")
        is_valid = amount < threshold
        msg = "Pass" if is_valid else "Amount exceeds threshold"
        return (is_valid, msg)

class ExcelColumnValidator:
    """
    节点：校验 Excel 指定列的数值范围
    """
    @classmethod
    def INPUT_TYPES(s):
        return {
            "required": {
                "dataframe": ("DATAFRAME",),
                "column_name": ("STRING", {"default": "amount"}),
                "min_value": ("FLOAT", {"default": 0.0, "min": 0.0}),
                "max_value": ("FLOAT", {"default": 1000000.0}),
            }
        }

    RETURN_TYPES = ("DATAFRAME", "STRING")
    RETURN_NAMES = ("filtered_df", "report")
    FUNCTION = "execute_validation"
    CATEGORY = "审计/数据校验"

    def execute_validation(self, dataframe, column_name, min_value, max_value):
        print(f"Validating column '{column_name}' range [{min_value}, {max_value}]")
        
        if dataframe is None:
             return (None, "Error: DataFrame is None")

        if column_name not in dataframe.columns:
            return (dataframe, f"Error: Column {column_name} not found. Available: {list(dataframe.columns)}")
        
        # 筛选异常数据
        # 注意: 实际使用中可能需要处理非数值类型
        try:
            mask = (dataframe[column_name] < min_value) | (dataframe[column_name] > max_value)
            outliers = dataframe[mask]
            report = f"Found {len(outliers)} rows out of range [{min_value}, {max_value}]"
            print(report)
            return (outliers, report)
        except Exception as e:
            return (dataframe, f"Error calculating validation: {str(e)}")

NODE_CLASS_MAPPINGS = {
    "AuditCheckNode": AuditCheckNode,
    "ExcelColumnValidator": ExcelColumnValidator
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "AuditCheckNode": "金额合规校验",
    "ExcelColumnValidator": "Excel列值校验"
}
