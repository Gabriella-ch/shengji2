import { BaseNode } from '@/nodes/BaseNode';
import { nodeRegistry } from '@/core/registry/NodeRegistry';

/**
 * 工作流说明书节点 - 类似 ComfyUI 的 Note 节点
 * 用于在工作流中显示详细的使用说明、文件格式要求、操作步骤等
 */
export class WorkflowNoteNode extends BaseNode {
  constructor() {
    super('WorkflowNote');
    // 默认尺寸较大，适合显示多行文本（参考 ComfyUI Note 节点）
    this.size = { width: 800, height: 600 };
    this.autoResize = false; // 禁用自动调整，允许手动调整大小
  }

  draw(ctx: CanvasRenderingContext2D) {
    const { width, height } = this.size;
    const padding = 12;
    
    // 获取文本内容
    const text = this.data['note_text'] || '';
    const fontSize = this.data['font_size'] || 11;
    const textColor = this.data['text_color'] || '#e0e0e0';
    const bgColor = this.data['bg_color'] || '#2a2a2a';
    
    // 确保颜色变量已定义
    const finalBgColor = bgColor || '#2a2a2a';
    const finalTextColor = textColor || '#e0e0e0';
    
    // 绘制背景（类似 ComfyUI 的 Note 节点，半透明背景）
    // 确保背景色足够明显，与画布背景区分开
    ctx.fillStyle = finalBgColor;
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 6);
    ctx.fill();
    ctx.stroke();
    
    // 绘制文本（支持多行，直接显示在画布上）
    ctx.fillStyle = finalTextColor;
    ctx.font = `${fontSize}px Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    
    // 文本换行处理（按行分割，支持 \n）
    const textLines = text ? text.split('\n') : [];
    const lineHeight = fontSize * 1.4;
    const maxWidth = width - padding * 2;
    let y = padding;
    
    if (textLines.length === 0 || !text) {
      // 如果文本为空，显示提示文字（灰色）
      ctx.fillStyle = '#888';
      ctx.font = `${fontSize}px Arial, sans-serif`;
      ctx.fillText('双击编辑说明...', padding, padding);
      return;
    }
    
    for (const line of textLines) {
      if (y + lineHeight > height - padding) {
        // 超出显示区域，显示省略号
        ctx.fillStyle = '#888';
        ctx.fillText('...', padding, y);
        break;
      }
      
      // 如果单行太长，需要进一步换行
      const wrappedLines = this.wrapText(ctx, line, maxWidth);
      for (const wrappedLine of wrappedLines) {
        if (y + lineHeight > height - padding) {
          ctx.fillStyle = '#888';
          ctx.fillText('...', padding, y);
          break;
        }
        ctx.fillStyle = finalTextColor;
        ctx.fillText(wrappedLine, padding, y);
        y += lineHeight;
      }
    }
  }
  
  /**
   * 文本换行处理
   */
  private wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(testLine);
      
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    
    if (currentLine) {
      lines.push(currentLine);
    }
    
    // 处理超长单词（强制换行）
    const wrappedLines: string[] = [];
    for (const line of lines) {
      if (ctx.measureText(line).width <= maxWidth) {
        wrappedLines.push(line);
      } else {
        // 强制按字符分割
        let current = '';
        for (const char of line) {
          const test = current + char;
          if (ctx.measureText(test).width > maxWidth && current) {
            wrappedLines.push(current);
            current = char;
          } else {
            current = test;
          }
        }
        if (current) wrappedLines.push(current);
      }
    }
    
    return wrappedLines.length > 0 ? wrappedLines : lines;
  }
}

nodeRegistry.registerNode({
  type: 'WorkflowNote',
  title: '工作流说明',
  titleEn: 'Workflow Note',
  category: '工具',
  inputs: [], // 无输入端点
  outputs: [], // 无输出端点
  properties: [
    {
      name: 'note_text',
      label: '说明内容',
      type: 'textarea',
      placeholder: '请输入工作流使用说明...\n\n包括：\n1. 文件格式要求\n2. 节点操作步骤\n3. 输出内容说明',
      defaultValue: '工作流使用说明\n\n1. 文件格式要求\n2. 节点操作步骤\n3. 输出内容说明',
      description: '详细的工作流使用说明，支持多行文本。可以包含文件格式要求、操作步骤、输出说明等。'
    },
    {
      name: 'font_size',
      label: '字体大小',
      type: 'number',
      defaultValue: 12,
      min: 8,
      max: 20,
      description: '说明文字的字体大小（8-20）'
    },
    {
      name: 'text_color',
      label: '文字颜色',
      type: 'string',
      defaultValue: '#e0e0e0',
      description: '文字颜色（十六进制格式，如 #e0e0e0）'
    },
    {
      name: 'bg_color',
      label: '背景颜色',
      type: 'string',
      defaultValue: '#2a2a2a',
      description: '背景颜色（十六进制格式，如 #2a2a2a）'
    }
  ],
  description: '工作流说明书节点，用于在工作流中显示详细的使用说明、文件格式要求、操作步骤和输出内容说明。类似 ComfyUI 的 Note 节点。'
});

