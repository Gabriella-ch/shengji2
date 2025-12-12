"""
Python Script Node - Allows users to write custom Python code with security sandbox
"""
import pandas as pd
import numpy as np
from io import StringIO
import sys
from typing import Any, Dict, Optional
from RestrictedPython import compile_restricted
from RestrictedPython import safe_globals, safe_builtins, limited_builtins, utility_builtins
from RestrictedPython.Guards import guarded_iter_unpack_sequence, safer_getattr, full_write_guard
from RestrictedPython.PrintCollector import PrintCollector


class SafePrintCollector:
    """
    A size-limited PrintCollector to prevent DoS attacks via excessive printing.
    Drop-in replacement for RestrictedPython.PrintCollector.
    """
    def __init__(self, _getattr_=None, max_size=100 * 1024):  # Default 100KB limit
        self.txt = []
        self._getattr_ = _getattr_
        self.max_size = max_size
        self.current_size = 0
        self.limit_reached = False

    def write(self, text):
        if self.limit_reached:
            return
            
        text_len = len(text)
        if self.current_size + text_len > self.max_size:
            remaining = self.max_size - self.current_size
            if remaining > 0:
                self.txt.append(text[:remaining])
            self.txt.append("\n[System: Output truncated - Limit exceeded]")
            self.current_size = self.max_size
            self.limit_reached = True
        else:
            self.txt.append(text)
            self.current_size += text_len

    def __call__(self):
        return ''.join(self.txt)

    def _call_print(self, *objects, **kwargs):
        if kwargs.get('file', None) is None:
            kwargs['file'] = self
        else:
            self._getattr_(kwargs['file'], 'write')       

        print(*objects, **kwargs)


class PythonScriptNode:
    """
    Execute custom Python code in a restricted sandbox environment.
    Allows users to write audit logic without deploying code.
    
    Security: Uses RestrictedPython to prevent:
    - File system access (no open, os.remove, etc.)
    - Network access (no socket, urllib, etc.)
    - Subprocess execution
    - Dangerous imports
    
    Whitelist: pandas, numpy, basic Python builtins
    """
    
    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "script": ("STRING", {
                    "multiline": True,
                    "default": """# Available variables:
# - df: Input DataFrame (if connected)
# - np: numpy module
# - pd: pandas module

# Your code here:
result = df.copy()
result['new_column'] = result['amount'] * 1.1
print(f"Processed {len(result)} rows")

# Return value (must be a DataFrame or tuple of values)
return result
""",
                    "dynamicPrompts": False  # Disable dynamic prompts for code editor
                }),
            },
            "optional": {
                "dataframe": ("DATAFRAME",),  # Optional input DataFrame
            }
        }
    
    RETURN_TYPES = ("DATAFRAME", "STRING")
    RETURN_NAMES = ("output", "console_log")
    FUNCTION = "execute_script"
    CATEGORY = "高级/脚本"
    
    def _create_safe_environment(self, input_df: Optional[pd.DataFrame] = None, print_collector: Optional[SafePrintCollector] = None) -> Dict[str, Any]:
        """
        Create a safe execution environment with whitelisted modules and functions.
        
        Args:
            input_df: Optional input DataFrame to expose as 'df'
            print_collector: Optional SafePrintCollector instance for capturing print output
            
        Returns:
            Dictionary of safe globals
        """
        # Start with RestrictedPython's safe_globals
        restricted_globals = safe_globals.copy()
        
        # Add safe builtins (len, range, enumerate, etc.)
        restricted_globals['__builtins__'] = {
            **limited_builtins,
            **utility_builtins,
            # Safe iteration
            '_iter_unpack_sequence_': guarded_iter_unpack_sequence,
            '_getiter_': iter,  # Use standard iter for RestrictedPython 7.x
            # Basic Python builtins we allow
            'len': len,
            'range': range,
            'enumerate': enumerate,
            'zip': zip,
            'map': map,
            'filter': filter,
            'sorted': sorted,
            'sum': sum,
            'min': min,
            'max': max,
            'abs': abs,
            'round': round,
            'int': int,
            'float': float,
            'str': str,
            'bool': bool,
            'list': list,
            'dict': dict,
            'set': set,
            'tuple': tuple,
            'print': print,  # Will be redirected to StringIO
            'isinstance': isinstance,
            'type': type,
        }
        
        # RestrictedPython 7.x requires various helpers
        def _getitem(obj, index):
            """Allow dictionary/list/DataFrame access"""
            return obj[index]
        
        def _setitem(obj, index, value):
            """Allow setting items in DataFrame/dict/list"""
            obj[index] = value
        
        def _write(obj):
            """Allow writing to objects - we trust pandas/numpy"""
            return obj
        
        def _inplacevar(op, target, value):
            """Handle in-place operations like +=, -=, etc."""
            return op(target, value)
        
        # Use PrintCollector for proper print support
        # RestrictedPython calls _print_(_getattr_) to get a PrintCollector instance
        if print_collector is not None:
            restricted_globals['_print_'] = lambda _getattr: print_collector
        else:
            # Fallback: create inline print collector
            _print_collector = SafePrintCollector(safer_getattr)
            restricted_globals['_print_'] = lambda _getattr: _print_collector
        
        # Use RestrictedPython guards with DataFrame support
        restricted_globals['_getattr_'] = safer_getattr
        restricted_globals['_inplacevar_'] = _inplacevar
        restricted_globals['_getitem_'] = _getitem
        restricted_globals['_setitem_'] = _setitem
        restricted_globals['_write_'] = _write  # Simpler write guard for DataFrames
        
        # Add to __builtins__ as well
        restricted_globals['__builtins__']['_getitem_'] = _getitem
        restricted_globals['__builtins__']['_setitem_'] = _setitem
        restricted_globals['__builtins__']['_getattr_'] = safer_getattr
        restricted_globals['__builtins__']['_write_'] = _write
        
        # Whitelist safe modules
        restricted_globals['pd'] = pd
        restricted_globals['np'] = np
        restricted_globals['pandas'] = pd
        restricted_globals['numpy'] = np
        
        # Expose input DataFrame if provided
        if input_df is not None:
            restricted_globals['df'] = input_df
        
        return restricted_globals
    
    def execute_script(self, script: str, dataframe: Optional[pd.DataFrame] = None) -> tuple:
        """
        Execute user-provided Python script in a restricted environment.
        
        Args:
            script: Python code to execute
            dataframe: Optional input DataFrame
            
        Returns:
            Tuple of (output_dataframe, console_log)
        """
        print(f"[PythonScriptNode] Executing script (length: {len(script)} chars)")
        
        # Capture print() output
        console_output = StringIO()
        original_stdout = sys.stdout
        sys.stdout = console_output
        
        # Create PrintCollector to capture print() output from RestrictedPython
        _print_collector = SafePrintCollector(safer_getattr)
        
        # Create safe execution environment with print collector
        safe_env = self._create_safe_environment(dataframe, _print_collector)
        
        try:
            # Compile the restricted code
            compile_result = compile_restricted(
                script,
                filename='<user_script>',
                mode='exec'
            )
            
            # Check for compilation errors
            # In RestrictedPython 7.x, compile_restricted returns CompileResult
            if hasattr(compile_result, 'errors') and compile_result.errors:
                error_msg = "Compilation errors:\n" + "\n".join(compile_result.errors)
                print(error_msg)
                sys.stdout = original_stdout
                return (dataframe if dataframe is not None else pd.DataFrame(), 
                        console_output.getvalue() + "\n❌ " + error_msg)
            
            if hasattr(compile_result, 'warnings') and compile_result.warnings:
                warning_msg = "Warnings:\n" + "\n".join(compile_result.warnings)
                print(warning_msg)
            
            # Get the compiled code object
            byte_code = compile_result.code if hasattr(compile_result, 'code') else compile_result
            
            # Execute the code
            exec(byte_code, safe_env)
            
            # Get the return value
            # User can either:
            # 1. Set a variable named 'result' or 'output'
            # 2. Use 'return' statement (needs to be in a function)
            result_df = safe_env.get('result')
            if result_df is None:
                result_df = safe_env.get('output')
            
            if result_df is None:
                # If no result variable, return the input dataframe
                result_df = dataframe if dataframe is not None else pd.DataFrame()
                print("⚠️ No 'result' or 'output' variable found. Returning input DataFrame.")
            
            # Validate result is a DataFrame
            if not isinstance(result_df, pd.DataFrame):
                error_msg = f"❌ Error: Script must return a DataFrame, got {type(result_df)}"
                print(error_msg)
                sys.stdout = original_stdout
                return (dataframe if dataframe is not None else pd.DataFrame(), 
                        console_output.getvalue())
            
            print(f"✅ Script executed successfully. Output shape: {result_df.shape}")
            
        except Exception as e:
            error_msg = f"❌ Runtime Error: {type(e).__name__}: {str(e)}"
            print(error_msg)
            import traceback
            print("\nTraceback:")
            print(traceback.format_exc())
            
            sys.stdout = original_stdout
            return (dataframe if dataframe is not None else pd.DataFrame(), 
                    console_output.getvalue())
        
        finally:
            sys.stdout = original_stdout
        
        # Collect console output from both StringIO and RestrictedPython's PrintCollector
        console_log = console_output.getvalue()
        
        # Get RestrictedPython's print output from PrintCollector
        if _print_collector is not None:
            try:
                # Call the PrintCollector instance to get collected output
                collected_output = _print_collector()
                if collected_output:
                    # Prepend collected output if not already in console_log
                    if collected_output not in console_log:
                        console_log = collected_output + console_log
            except Exception as e:
                # If PrintCollector fails, just use what we have
                pass
        
        return (result_df, console_log)


# Node registration
NODE_CLASS_MAPPINGS = {
    "PythonScriptNode": PythonScriptNode
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "PythonScriptNode": "Python 脚本 💻"
}
