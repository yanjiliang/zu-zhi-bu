#!/usr/bin/env node

/**
 * claude-project-init CLI 入口
 *
 * 用法:
 *   claude-project-init <document-path> [options]
 *
 * 选项:
 *   -o, --output <dir>   输出目录 (默认: 当前目录)
 *   -y, --yes             跳过交互确认
 *   -v, --verbose         详细输出
 *   -h, --help            显示帮助
 *
 * 示例:
 *   claude-project-init ./prd.md
 *   claude-project-init ./spec.pdf -o ./my-project
 */

import { Command } from 'commander';
import { CLIOptions } from '../src/types';

const program = new Command();

program
  .name('claude-project-init')
  .description(
    'AI-powered project initializer - reads product docs and generates CLAUDE.md'
  )
  .version('0.1.0')
  .argument('<document>', 'Path to product document (Markdown, PDF, or HTML)')
  .option('-o, --output <dir>', 'Output directory', '.')
  .option('-y, --yes', 'Skip interactive confirmations', false)
  .option('-v, --verbose', 'Enable verbose output', false)
  .action(async (document: string, options: Omit<CLIOptions, 'input'>) => {
    const cliOptions: CLIOptions = {
      input: document,
      ...options,
    };

    // TODO: 实现主流程
    // 1. 解析文档
    // 2. AI 分析
    // 3. 用户选择技术栈
    // 4. 匹配 MCP/Skills
    // 5. 生成 CLAUDE.md
    console.log('claude-project-init v0.1.0');
    console.log('Input:', cliOptions.input);
    console.log('Output:', cliOptions.output);
  });

program.parse();
