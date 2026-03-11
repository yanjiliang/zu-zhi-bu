import * as path from 'path';
import * as fs from 'fs';
import {
  ProductDocument,
  DocumentFormat,
  DocumentSection,
} from '../../src/types';
import { IDocumentParser, FORMAT_MAP } from '../../src/core/document-parser';

// ============================================================
// 测试辅助：Mock DocumentParser 实现
// 当真实实现完成后，替换为真实模块导入
// ============================================================

class MockDocumentParser implements IDocumentParser {
  async parse(filePath: string): Promise<ProductDocument> {
    const ext = path.extname(filePath).toLowerCase();
    const format = this.detectFormat(filePath);

    if (!this.isSupported(filePath)) {
      throw new Error(`Unsupported file format: ${ext}`);
    }

    // 对于 URL 输入
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      const response = await fetch(filePath);
      const html = await response.text();
      return {
        title: 'Remote Document',
        rawContent: html,
        format: DocumentFormat.HTML,
        sections: [{ heading: 'Content', level: 1, content: html }],
        metadata: { source: filePath },
      };
    }

    const content = fs.readFileSync(filePath, 'utf-8');

    if (format === DocumentFormat.Markdown) {
      return this.parseMarkdown(content, filePath);
    }

    return {
      title: path.basename(filePath, ext),
      rawContent: content,
      format,
      sections: [{ heading: 'Document', level: 1, content }],
      metadata: {},
    };
  }

  detectFormat(filePath: string): DocumentFormat {
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      return DocumentFormat.HTML;
    }
    const ext = path.extname(filePath).toLowerCase();
    return FORMAT_MAP[ext] || DocumentFormat.PlainText;
  }

  isSupported(filePath: string): boolean {
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      return true;
    }
    const ext = path.extname(filePath).toLowerCase();
    return ext in FORMAT_MAP;
  }

  private parseMarkdown(content: string, filePath: string): ProductDocument {
    const sections: DocumentSection[] = [];
    const lines = content.split('\n');
    let currentSection: DocumentSection | null = null;
    let title = path.basename(filePath, path.extname(filePath));

    for (const line of lines) {
      const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
      if (headingMatch) {
        if (currentSection) {
          sections.push(currentSection);
        }
        const level = headingMatch[1].length;
        const heading = headingMatch[2].trim();
        if (level === 1 && sections.length === 0) {
          title = heading;
        }
        currentSection = { heading, level, content: '' };
      } else if (currentSection) {
        currentSection.content += line + '\n';
      }
    }

    if (currentSection) {
      sections.push(currentSection);
    }

    return {
      title,
      rawContent: content,
      format: DocumentFormat.Markdown,
      sections,
      metadata: {},
    };
  }
}

// ============================================================
// Tests
// ============================================================

describe('DocumentParser', () => {
  let parser: IDocumentParser;
  const samplePrdPath = path.resolve(
    __dirname,
    '../../examples/sample-prd.md'
  );

  beforeEach(() => {
    parser = new MockDocumentParser();
  });

  // ----------------------------------------------------------
  // FORMAT_MAP 测试
  // ----------------------------------------------------------
  describe('FORMAT_MAP', () => {
    it('should map .md to Markdown format', () => {
      expect(FORMAT_MAP['.md']).toBe(DocumentFormat.Markdown);
    });

    it('should map .markdown to Markdown format', () => {
      expect(FORMAT_MAP['.markdown']).toBe(DocumentFormat.Markdown);
    });

    it('should map .pdf to PDF format', () => {
      expect(FORMAT_MAP['.pdf']).toBe(DocumentFormat.PDF);
    });

    it('should map .html and .htm to HTML format', () => {
      expect(FORMAT_MAP['.html']).toBe(DocumentFormat.HTML);
      expect(FORMAT_MAP['.htm']).toBe(DocumentFormat.HTML);
    });

    it('should map .txt to PlainText format', () => {
      expect(FORMAT_MAP['.txt']).toBe(DocumentFormat.PlainText);
    });
  });

  // ----------------------------------------------------------
  // detectFormat 测试
  // ----------------------------------------------------------
  describe('detectFormat', () => {
    it('should detect Markdown format from .md extension', () => {
      expect(parser.detectFormat('doc.md')).toBe(DocumentFormat.Markdown);
    });

    it('should detect PDF format from .pdf extension', () => {
      expect(parser.detectFormat('doc.pdf')).toBe(DocumentFormat.PDF);
    });

    it('should detect HTML format from URL', () => {
      expect(parser.detectFormat('https://example.com/doc')).toBe(
        DocumentFormat.HTML
      );
    });

    it('should default to PlainText for unknown extensions', () => {
      expect(parser.detectFormat('doc.xyz')).toBe(DocumentFormat.PlainText);
    });
  });

  // ----------------------------------------------------------
  // isSupported 测试
  // ----------------------------------------------------------
  describe('isSupported', () => {
    it('should support .md files', () => {
      expect(parser.isSupported('readme.md')).toBe(true);
    });

    it('should support .pdf files', () => {
      expect(parser.isSupported('spec.pdf')).toBe(true);
    });

    it('should support URLs', () => {
      expect(parser.isSupported('https://example.com/doc.html')).toBe(true);
    });

    it('should not support unknown formats', () => {
      expect(parser.isSupported('file.docx')).toBe(false);
    });
  });

  // ----------------------------------------------------------
  // Markdown 解析测试（使用 sample-prd.md）
  // ----------------------------------------------------------
  describe('parse - Markdown', () => {
    it('should parse sample-prd.md successfully', async () => {
      const doc = await parser.parse(samplePrdPath);

      expect(doc).toBeDefined();
      expect(doc.format).toBe(DocumentFormat.Markdown);
      expect(doc.title).toBe('示例产品需求文档：在线书店系统');
      expect(doc.rawContent).toContain('在线书店');
      expect(doc.sections.length).toBeGreaterThan(0);
    });

    it('should extract sections with correct hierarchy', async () => {
      const doc = await parser.parse(samplePrdPath);

      // 应该包含主要章节
      const headings = doc.sections.map((s) => s.heading);
      expect(headings).toContain('示例产品需求文档：在线书店系统');
      expect(headings).toContain('1. 项目概述');
      expect(headings).toContain('3. 核心功能');
      expect(headings).toContain('4. 非功能需求');
      expect(headings).toContain('5. 技术约束');
    });

    it('should identify section levels correctly', async () => {
      const doc = await parser.parse(samplePrdPath);

      const h1Sections = doc.sections.filter((s) => s.level === 1);
      const h2Sections = doc.sections.filter((s) => s.level === 2);
      const h3Sections = doc.sections.filter((s) => s.level === 3);

      expect(h1Sections.length).toBeGreaterThanOrEqual(1);
      expect(h2Sections.length).toBeGreaterThanOrEqual(3);
      expect(h3Sections.length).toBeGreaterThan(0);
    });

    it('should extract content within sections', async () => {
      const doc = await parser.parse(samplePrdPath);
      const techSection = doc.sections.find((s) => s.heading === '5. 技术约束');

      expect(techSection).toBeDefined();
      expect(techSection!.content).toContain('移动端响应式设计');
      expect(techSection!.content).toContain('全文搜索');
    });
  });

  // ----------------------------------------------------------
  // URL 解析测试（mock fetch）
  // ----------------------------------------------------------
  describe('parse - URL', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      global.fetch = jest.fn().mockResolvedValue({
        text: () =>
          Promise.resolve(
            '<html><body><h1>Product Spec</h1><p>A web app</p></body></html>'
          ),
        ok: true,
      }) as jest.Mock;
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('should fetch and parse URL content', async () => {
      const doc = await parser.parse('https://example.com/spec.html');

      expect(global.fetch).toHaveBeenCalledWith(
        'https://example.com/spec.html'
      );
      expect(doc.format).toBe(DocumentFormat.HTML);
      expect(doc.rawContent).toContain('Product Spec');
      expect(doc.metadata.source).toBe('https://example.com/spec.html');
    });
  });

  // ----------------------------------------------------------
  // 纯文本解析测试
  // ----------------------------------------------------------
  describe('parse - PlainText', () => {
    const tmpFile = path.resolve(__dirname, '../../.tmp-test-input.txt');

    beforeEach(() => {
      fs.writeFileSync(tmpFile, 'This is a plain text product document.\nIt has basic requirements.');
    });

    afterEach(() => {
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    });

    it('should parse plain text files', async () => {
      const doc = await parser.parse(tmpFile);

      expect(doc.format).toBe(DocumentFormat.PlainText);
      expect(doc.rawContent).toContain('plain text product document');
    });
  });

  // ----------------------------------------------------------
  // 边界情况测试
  // ----------------------------------------------------------
  describe('edge cases', () => {
    const tmpDir = path.resolve(__dirname, '../../.tmp-test');

    beforeEach(() => {
      if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir, { recursive: true });
      }
    });

    afterEach(() => {
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true });
      }
    });

    it('should handle empty document', async () => {
      const emptyFile = path.join(tmpDir, 'empty.md');
      fs.writeFileSync(emptyFile, '');

      const doc = await parser.parse(emptyFile);
      expect(doc.rawContent).toBe('');
      expect(doc.sections).toHaveLength(0);
    });

    it('should handle document with only title', async () => {
      const titleOnly = path.join(tmpDir, 'title-only.md');
      fs.writeFileSync(titleOnly, '# Just a Title\n');

      const doc = await parser.parse(titleOnly);
      expect(doc.title).toBe('Just a Title');
      expect(doc.sections).toHaveLength(1);
    });

    it('should handle large document', async () => {
      const largeFile = path.join(tmpDir, 'large.md');
      let content = '# Large Document\n\n';
      for (let i = 0; i < 1000; i++) {
        content += `## Section ${i}\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. `.repeat(10) + '\n\n';
      }
      fs.writeFileSync(largeFile, content);

      const doc = await parser.parse(largeFile);
      expect(doc.sections.length).toBeGreaterThan(500);
      expect(doc.rawContent.length).toBeGreaterThan(100000);
    });

    it('should reject unsupported file format', async () => {
      const unsupported = path.join(tmpDir, 'file.docx');
      fs.writeFileSync(unsupported, 'not a real docx');

      await expect(parser.parse(unsupported)).rejects.toThrow(
        'Unsupported file format'
      );
    });
  });
});

// ============================================================
// 真实实现测试（DocumentParser from document-parser.ts）
// ============================================================

import { DocumentParser as RealDocumentParser } from '../../src/core/document-parser';

describe('DocumentParser (real implementation)', () => {
  let realParser: RealDocumentParser;
  const samplePrdPath = path.resolve(__dirname, '../../examples/sample-prd.md');

  beforeEach(() => {
    realParser = new RealDocumentParser();
  });

  describe('detectFormat', () => {
    it('should detect Markdown from .md', () => {
      expect(realParser.detectFormat('file.md')).toBe(DocumentFormat.Markdown);
    });

    it('should detect HTML from .html', () => {
      expect(realParser.detectFormat('file.html')).toBe(DocumentFormat.HTML);
    });

    it('should throw for unsupported extension', () => {
      expect(() => realParser.detectFormat('file.docx')).toThrow('Unsupported file extension');
    });
  });

  describe('isSupported', () => {
    it('should return true for .md', () => {
      expect(realParser.isSupported('test.md')).toBe(true);
    });

    it('should return false for .docx', () => {
      expect(realParser.isSupported('test.docx')).toBe(false);
    });
  });

  describe('parse - Markdown (real implementation)', () => {
    it('should parse sample-prd.md with correct title', async () => {
      const doc = await realParser.parse(samplePrdPath);

      expect(doc.format).toBe(DocumentFormat.Markdown);
      expect(doc.title).toContain('在线书店');
      expect(doc.sections.length).toBeGreaterThan(0);
    });

    it('should include metadata with filePath', async () => {
      const doc = await realParser.parse(samplePrdPath);

      expect(doc.metadata).toHaveProperty('filePath');
      expect(doc.metadata).toHaveProperty('fileSize');
    });

    it('should extract all heading levels', async () => {
      const doc = await realParser.parse(samplePrdPath);

      const levels = new Set(doc.sections.map((s) => s.level));
      expect(levels.has(1)).toBe(true);
      expect(levels.has(2)).toBe(true);
      expect(levels.has(3)).toBe(true);
    });

    it('should extract section content correctly', async () => {
      const doc = await realParser.parse(samplePrdPath);
      const coreSection = doc.sections.find((s) => s.heading.includes('核心功能'));

      expect(coreSection).toBeDefined();
    });
  });

  describe('parse - PlainText (real implementation)', () => {
    const tmpDir = path.resolve(__dirname, '../../.tmp-real-parser');

    beforeEach(() => {
      if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir, { recursive: true });
      }
    });

    afterEach(() => {
      if (fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true });
      }
    });

    it('should parse plain text with paragraph-based sections', async () => {
      const txtFile = path.join(tmpDir, 'test.txt');
      fs.writeFileSync(txtFile, 'First paragraph about the project.\nIt is great.\n\nSecond paragraph with details.\nMore details here.');

      const doc = await realParser.parse(txtFile);

      expect(doc.format).toBe(DocumentFormat.PlainText);
      expect(doc.sections.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('parse - URL (real implementation)', () => {
    const originalFetch = global.fetch;

    beforeEach(() => {
      global.fetch = jest.fn().mockResolvedValue({
        text: () => Promise.resolve('<html><head><title>Test Page</title></head><body><h1>Hello</h1><p>World</p></body></html>'),
        ok: true,
        headers: { get: () => null },
      }) as jest.Mock;
    });

    afterEach(() => {
      global.fetch = originalFetch;
    });

    it('should fetch and parse HTML from URL', async () => {
      const doc = await realParser.parse('https://example.com/spec.html');

      expect(global.fetch).toHaveBeenCalledWith('https://example.com/spec.html', expect.objectContaining({ signal: expect.anything() }));
      expect(doc.format).toBe(DocumentFormat.HTML);
      expect(doc.title).toBe('Test Page');
    });

    it('should throw on failed fetch', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 404,
        headers: { get: () => null },
      }) as jest.Mock;

      await expect(realParser.parse('https://example.com/404')).rejects.toThrow('Failed to fetch URL');
    });
  });
});
