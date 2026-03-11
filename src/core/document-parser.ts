import * as fs from 'fs/promises';
import * as path from 'path';
import * as cheerio from 'cheerio';
import pdfParse from 'pdf-parse';
import { ProductDocument, DocumentFormat, DocumentSection } from '../types';

/**
 * 文档解析器接口
 */
export interface IDocumentParser {
  parse(input: string): Promise<ProductDocument>;
  detectFormat(filePath: string): DocumentFormat;
  isSupported(filePath: string): boolean;
}

/**
 * 支持的文件扩展名到格式的映射
 */
export const FORMAT_MAP: Record<string, DocumentFormat> = {
  '.md': DocumentFormat.Markdown,
  '.markdown': DocumentFormat.Markdown,
  '.pdf': DocumentFormat.PDF,
  '.html': DocumentFormat.HTML,
  '.htm': DocumentFormat.HTML,
  '.txt': DocumentFormat.PlainText,
};

/**
 * 文档解析器实现
 * 支持 Markdown、PDF、HTML、纯文本格式的解析
 */
export class DocumentParser implements IDocumentParser {
  /**
   * 自动检测格式并解析文档
   */
  async parse(input: string): Promise<ProductDocument> {
    // 检测是否为 URL
    if (input.startsWith('http://') || input.startsWith('https://')) {
      return this.parseURL(input);
    }

    const format = this.detectFormat(input);
    switch (format) {
      case DocumentFormat.Markdown:
        return this.parseMarkdown(input);
      case DocumentFormat.PDF:
        return this.parsePDF(input);
      case DocumentFormat.HTML:
        return this.parseHTML(input);
      case DocumentFormat.PlainText:
        return this.parseText(input);
      default:
        throw new Error(`Unsupported format for file: ${input}`);
    }
  }

  /**
   * 检测文档格式
   */
  detectFormat(filePath: string): DocumentFormat {
    const ext = path.extname(filePath).toLowerCase();
    const format = FORMAT_MAP[ext];
    if (!format) {
      throw new Error(`Unsupported file extension: ${ext}`);
    }
    return format;
  }

  /**
   * 检查是否支持该文件格式
   */
  isSupported(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase();
    return ext in FORMAT_MAP;
  }

  /**
   * 解析 Markdown 文件
   */
  async parseMarkdown(filePath: string): Promise<ProductDocument> {
    const rawContent = await fs.readFile(filePath, 'utf-8');
    const sections = this.extractMarkdownSections(rawContent);
    const title = this.extractTitle(sections, rawContent);

    return {
      title,
      rawContent,
      format: DocumentFormat.Markdown,
      sections,
      metadata: {
        filePath,
        fileSize: String(Buffer.byteLength(rawContent, 'utf-8')),
      },
    };
  }

  /**
   * 解析 PDF 文件
   */
  async parsePDF(filePath: string): Promise<ProductDocument> {
    const buffer = await fs.readFile(filePath);
    const data = await pdfParse(buffer);
    const rawContent = data.text;
    const sections = this.extractPlainTextSections(rawContent);
    const title = this.extractTitle(sections, rawContent);

    return {
      title,
      rawContent,
      format: DocumentFormat.PDF,
      sections,
      metadata: {
        filePath,
        pageCount: String(data.numpages),
      },
    };
  }

  /**
   * 解析 URL（HTML 页面）
   */
  async parseURL(url: string): Promise<ProductDocument> {
    // URL 安全校验
    const parsed = new URL(url);

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error(`Unsupported URL scheme: ${parsed.protocol} (only http/https allowed)`);
    }

    const hostname = parsed.hostname.toLowerCase();
    if (this.isPrivateHost(hostname)) {
      throw new Error(`Access to private/internal addresses is not allowed: ${hostname}`);
    }

    // 使用 AbortController 设置 30 秒超时
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Failed to fetch URL: ${url} (${response.status})`);
      }

      // 检查响应大小（10MB 限制）
      const contentLength = response.headers.get('content-length');
      const MAX_SIZE = 10 * 1024 * 1024;
      if (contentLength && parseInt(contentLength, 10) > MAX_SIZE) {
        throw new Error(`Response too large: ${contentLength} bytes (limit: ${MAX_SIZE} bytes)`);
      }

      const html = await response.text();
      return this.parseHTMLContent(html, { sourceUrl: url });
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * 检查是否为内网/私有地址
   */
  private isPrivateHost(hostname: string): boolean {
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return true;
    }

    // 检查私有 IP 段
    const parts = hostname.split('.').map(Number);
    if (parts.length === 4 && parts.every((p) => !isNaN(p))) {
      // 10.x.x.x
      if (parts[0] === 10) return true;
      // 172.16.0.0 - 172.31.255.255
      if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
      // 192.168.x.x
      if (parts[0] === 192 && parts[1] === 168) return true;
      // 169.254.x.x (link-local)
      if (parts[0] === 169 && parts[1] === 254) return true;
    }

    return false;
  }

  /**
   * 解析 HTML 文件
   */
  async parseHTML(filePath: string): Promise<ProductDocument> {
    const html = await fs.readFile(filePath, 'utf-8');
    return this.parseHTMLContent(html, { filePath });
  }

  /**
   * 解析纯文本文件
   */
  async parseText(filePath: string): Promise<ProductDocument> {
    const rawContent = await fs.readFile(filePath, 'utf-8');
    const sections = this.extractPlainTextSections(rawContent);
    const title = this.extractTitle(sections, rawContent);

    return {
      title,
      rawContent,
      format: DocumentFormat.PlainText,
      sections,
      metadata: { filePath },
    };
  }

  /**
   * 解析 HTML 内容
   */
  private parseHTMLContent(
    html: string,
    metadata: Record<string, string>
  ): ProductDocument {
    const $ = cheerio.load(html);

    // 移除 script 和 style 标签
    $('script, style').remove();

    const sections: DocumentSection[] = [];
    $('h1, h2, h3, h4, h5, h6').each((_, el) => {
      const $el = $(el);
      const tagName = (el as { tagName: string }).tagName.toLowerCase();
      const level = parseInt(tagName.charAt(1), 10);
      const heading = $el.text().trim();

      // 收集该标题后到下一个同级或更高级标题之间的内容
      let content = '';
      let next = $el.next();
      while (next.length > 0) {
        const nextTag = (next[0] as { tagName?: string }).tagName?.toLowerCase();
        if (nextTag && /^h[1-6]$/.test(nextTag)) {
          const nextLevel = parseInt(nextTag.charAt(1), 10);
          if (nextLevel <= level) break;
        }
        content += next.text().trim() + '\n';
        next = next.next();
      }

      sections.push({ heading, level, content: content.trim() });
    });

    const title =
      $('title').text().trim() ||
      $('h1').first().text().trim() ||
      'Untitled Document';
    const rawContent = $('body').text().trim();

    return {
      title,
      rawContent,
      format: DocumentFormat.HTML,
      sections,
      metadata,
    };
  }

  /**
   * 从 Markdown 内容提取章节
   */
  private extractMarkdownSections(content: string): DocumentSection[] {
    const sections: DocumentSection[] = [];
    const lines = content.split('\n');
    let currentHeading = '';
    let currentLevel = 0;
    let currentContent: string[] = [];

    for (const line of lines) {
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        // 保存前一个章节
        if (currentHeading || currentContent.length > 0) {
          sections.push({
            heading: currentHeading,
            level: currentLevel,
            content: currentContent.join('\n').trim(),
          });
        }
        currentLevel = headingMatch[1].length;
        currentHeading = headingMatch[2].trim();
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    }

    // 保存最后一个章节
    if (currentHeading || currentContent.length > 0) {
      sections.push({
        heading: currentHeading,
        level: currentLevel,
        content: currentContent.join('\n').trim(),
      });
    }

    return sections;
  }

  /**
   * 从纯文本提取章节（基于空行分段）
   */
  private extractPlainTextSections(content: string): DocumentSection[] {
    const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim());
    return paragraphs.map((paragraph, index) => {
      const lines = paragraph.trim().split('\n');
      const firstLine = lines[0].trim();
      const rest = lines.slice(1).join('\n').trim();

      return {
        heading: firstLine.length < 100 ? firstLine : `Section ${index + 1}`,
        level: 1,
        content: firstLine.length < 100 ? rest : paragraph.trim(),
      };
    });
  }

  /**
   * 从章节中提取文档标题
   */
  private extractTitle(
    sections: DocumentSection[],
    rawContent: string
  ): string {
    // 优先使用 h1 标题
    const h1 = sections.find((s) => s.level === 1);
    if (h1?.heading) return h1.heading;

    // 使用第一个有标题的章节
    const firstWithHeading = sections.find((s) => s.heading);
    if (firstWithHeading?.heading) return firstWithHeading.heading;

    // 使用第一行非空文本
    const firstLine = rawContent.split('\n').find((l) => l.trim());
    if (firstLine) return firstLine.trim().slice(0, 100);

    return 'Untitled Document';
  }
}
