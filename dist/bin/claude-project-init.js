#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const commander_1 = require("commander");
const inquirer_1 = __importDefault(require("inquirer"));
const ora_1 = __importDefault(require("ora"));
const chalk_1 = __importDefault(require("chalk"));
const fs = __importStar(require("fs/promises"));
const fs_1 = require("fs");
const path = __importStar(require("path"));
const types_1 = require("../types");
// ============================================================
// 自定义错误类
// ============================================================
class CLIError extends Error {
    exitCode;
    constructor(message, exitCode = 1) {
        super(message);
        this.exitCode = exitCode;
        this.name = 'CLIError';
    }
}
// ============================================================
// 版本信息（从 package.json 动态读取）
// ============================================================
const pkg = JSON.parse((0, fs_1.readFileSync)(path.join(__dirname, '../../package.json'), 'utf-8'));
const VERSION = pkg.version;
// ============================================================
// 文档路径校验常量
// ============================================================
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50MB
// ============================================================
// UI 辅助函数
// ============================================================
function showBanner() {
    console.log('');
    console.log(chalk_1.default.cyan('╔══════════════════════════════════════════╗'));
    console.log(chalk_1.default.cyan('║') + chalk_1.default.bold.white('     🚀 Claude Project Initializer        ') + chalk_1.default.cyan('║'));
    console.log(chalk_1.default.cyan('║') + chalk_1.default.gray(' Generate CLAUDE.md from your product doc ') + chalk_1.default.cyan('║'));
    console.log(chalk_1.default.cyan('╚══════════════════════════════════════════╝'));
    console.log('');
}
function showSectionHeader(emoji, title) {
    console.log('');
    console.log(chalk_1.default.bold(`${emoji} ${title}`));
    console.log(chalk_1.default.gray('─'.repeat(40)));
}
function complexityColor(complexity) {
    switch (complexity) {
        case 'simple': return chalk_1.default.green('低');
        case 'medium': return chalk_1.default.yellow('中等');
        case 'complex': return chalk_1.default.red('高');
        case 'enterprise': return chalk_1.default.magenta('企业级');
        default: return complexity;
    }
}
const TECH_STACK_LABELS = {
    [types_1.TechStackCategory.Frontend]: '前端框架',
    [types_1.TechStackCategory.Backend]: '后端/API',
    [types_1.TechStackCategory.Database]: '数据库',
    [types_1.TechStackCategory.Deployment]: '部署平台',
    [types_1.TechStackCategory.Testing]: '测试框架',
};
// ============================================================
// 文档路径安全校验
// ============================================================
function validateDocumentPath(docPath) {
    // URL 输入：只允许 http/https
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(docPath)) {
        const url = new URL(docPath);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
            throw new CLIError(`不支持的 URL scheme：${url.protocol}，仅支持 http 和 https`);
        }
        return;
    }
    // 本地文件校验
    const resolvedPath = path.resolve(docPath);
    if (!(0, fs_1.existsSync)(resolvedPath)) {
        throw new CLIError(`文件不存在：${resolvedPath}`);
    }
    const stat = (0, fs_1.statSync)(resolvedPath);
    if (!stat.isFile()) {
        throw new CLIError(`路径不是文件：${resolvedPath}`);
    }
    if (stat.size > MAX_FILE_SIZE_BYTES) {
        const sizeMB = (stat.size / (1024 * 1024)).toFixed(1);
        throw new CLIError(`文件过大（${sizeMB}MB），最大支持 50MB`);
    }
}
// ============================================================
// --output 路径校验
// ============================================================
function validateOutputPath(outputPath) {
    const resolved = path.resolve(outputPath);
    const cwd = process.cwd();
    if (!resolved.startsWith(cwd + path.sep) && resolved !== cwd) {
        throw new CLIError(`输出路径必须在当前工作目录范围内：${cwd}\n  实际路径：${resolved}`);
    }
}
// ============================================================
// 核心交互流程
// ============================================================
/**
 * Step 1: 获取文档路径输入
 */
async function promptDocumentInput(docPathArg) {
    if (docPathArg) {
        validateDocumentPath(docPathArg);
        return docPathArg;
    }
    const { docPath } = await inquirer_1.default.prompt([
        {
            type: 'input',
            name: 'docPath',
            message: '请输入产品文档路径或 URL：',
            suffix: chalk_1.default.gray('\n  (支持: .md, .pdf, .txt, https://...)'),
            validate: (input) => {
                if (!input.trim())
                    return '请输入文档路径';
                try {
                    validateDocumentPath(input.trim());
                    return true;
                }
                catch (err) {
                    return err instanceof CLIError ? err.message : String(err);
                }
            },
        },
    ]);
    return docPath.trim();
}
/**
 * Step 2: 解析文档（带进度展示）
 */
async function parseDocument(docPath, parser) {
    const spinner = (0, ora_1.default)('正在解析文档...').start();
    try {
        const doc = await parser.parse(docPath);
        spinner.succeed(`文档解析完成（${doc.rawContent.length.toLocaleString()} 字符）`);
        return doc;
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        spinner.fail(`文档解析失败：${message}`);
        throw new CLIError(`文档解析失败：${message}`);
    }
}
/**
 * Step 3: AI 分析（带进度展示）
 */
async function analyzeDocument(doc, analyzer) {
    const spinner = (0, ora_1.default)('AI 分析中，识别项目类型和架构...').start();
    try {
        const analysis = await analyzer.analyze(doc);
        spinner.succeed(`分析完成：${analysis.description}`);
        return analysis;
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        spinner.fail(`AI 分析失败：${message}`);
        throw new CLIError(`AI 分析失败：${message}`);
    }
}
/**
 * Step 4: 展示分析结果并选择架构方案
 */
async function showAnalysisAndSelectArchitecture(analysis, autoConfirm) {
    showSectionHeader('📋', '项目分析结果');
    console.log(`${chalk_1.default.bold('项目类型：')}${analysis.projectType}`);
    console.log(`${chalk_1.default.bold('核心功能：')}${analysis.features.map(f => f.name).join('、')}`);
    console.log(`${chalk_1.default.bold('复杂度：')}${complexityColor(analysis.complexity)}`);
    console.log('');
    console.log(chalk_1.default.bold('推荐架构方案：'));
    analysis.architectureOptions.forEach((opt, i) => {
        const tag = opt.recommended ? chalk_1.default.green('（推荐）') : '';
        console.log(`  ${i + 1}. ${opt.name}${tag}`);
        if (opt.description) {
            console.log(chalk_1.default.gray(`     ${opt.description}`));
        }
    });
    if (autoConfirm) {
        const recommended = analysis.architectureOptions.find(o => o.recommended)
            || analysis.architectureOptions[0];
        console.log(chalk_1.default.gray(`\n自动选择：${recommended.name}`));
        return recommended;
    }
    const choices = analysis.architectureOptions.map((opt, i) => ({
        name: `${i + 1}. ${opt.name}${opt.recommended ? chalk_1.default.green('（推荐）') : ''}`,
        value: opt,
    }));
    const { architecture } = await inquirer_1.default.prompt([
        {
            type: 'list',
            name: 'architecture',
            message: '选择架构方案:',
            choices,
        },
    ]);
    return architecture;
}
/**
 * Step 5: 技术栈选择
 */
async function selectTechStack(recommendation, autoConfirm) {
    showSectionHeader('🛠', '技术栈选择');
    const selections = {};
    const categories = Object.values(types_1.TechStackCategory);
    for (const category of categories) {
        const options = recommendation[category];
        if (!options || options.length === 0)
            continue;
        const label = TECH_STACK_LABELS[category] || category;
        if (autoConfirm) {
            const recommended = options.find(o => o.recommended) || options[0];
            selections[category] = recommended;
            console.log(`${chalk_1.default.bold(label + ':')} ${recommended.name} ${chalk_1.default.gray('(自动)')}`);
            continue;
        }
        console.log('');
        console.log(chalk_1.default.bold(`${label}:`));
        const choices = options.map(opt => ({
            name: `${opt.name}${opt.recommended ? chalk_1.default.green(' - 推荐') : ''}${opt.description ? chalk_1.default.gray(', ' + opt.description) : ''}`,
            value: opt,
        }));
        const { selected } = await inquirer_1.default.prompt([
            {
                type: 'list',
                name: 'selected',
                message: `选择${label}:`,
                choices,
                default: options.findIndex(o => o.recommended),
            },
        ]);
        selections[category] = selected;
    }
    return selections;
}
/**
 * Step 6: MCP 推荐确认
 */
async function confirmMcpServers(mcpServers, autoConfirm) {
    if (mcpServers.length === 0)
        return [];
    showSectionHeader('🔌', '推荐 MCP Servers');
    mcpServers.forEach(server => {
        console.log(`  ${chalk_1.default.green('✓')} ${chalk_1.default.bold(server.name)}  ${chalk_1.default.gray(server.description)}`);
    });
    if (autoConfirm) {
        console.log(chalk_1.default.gray('\n已自动确认所有 MCP 配置'));
        return mcpServers;
    }
    const { confirmAll } = await inquirer_1.default.prompt([
        {
            type: 'confirm',
            name: 'confirmAll',
            message: '确认以上 MCP 配置？',
            default: true,
        },
    ]);
    if (confirmAll)
        return mcpServers;
    // Let user pick individual servers
    const { selectedServers } = await inquirer_1.default.prompt([
        {
            type: 'checkbox',
            name: 'selectedServers',
            message: '选择要启用的 MCP Servers:',
            choices: mcpServers.map(server => ({
                name: `${server.name} - ${server.description}`,
                value: server,
                checked: true,
            })),
        },
    ]);
    return selectedServers;
}
/**
 * Step 7: Skills 推荐确认
 */
async function confirmSkills(skills, autoConfirm) {
    if (skills.length === 0)
        return [];
    showSectionHeader('⚡', '推荐 Skills');
    skills.forEach(skill => {
        console.log(`  ${chalk_1.default.green('✓')} ${chalk_1.default.bold(skill.name)}  ${chalk_1.default.gray(skill.description)}`);
    });
    if (autoConfirm) {
        console.log(chalk_1.default.gray('\n已自动确认所有 Skills'));
        return skills;
    }
    const { confirmAll } = await inquirer_1.default.prompt([
        {
            type: 'confirm',
            name: 'confirmAll',
            message: '确认以上 Skills？',
            default: true,
        },
    ]);
    if (confirmAll)
        return skills;
    const { selectedSkills } = await inquirer_1.default.prompt([
        {
            type: 'checkbox',
            name: 'selectedSkills',
            message: '选择要启用的 Skills:',
            choices: skills.map(skill => ({
                name: `${skill.name} - ${skill.description}`,
                value: skill,
                checked: true,
            })),
        },
    ]);
    return selectedSkills;
}
/**
 * Step 8: 预览并生成 CLAUDE.md
 */
async function previewAndGenerate(claudeMdContent, outputPath, autoConfirm) {
    showSectionHeader('📄', 'CLAUDE.md 预览');
    // Show first 30 lines of preview
    const lines = claudeMdContent.split('\n');
    const previewLines = lines.slice(0, 30);
    previewLines.forEach(line => console.log(chalk_1.default.gray('  ' + line)));
    if (lines.length > 30) {
        console.log(chalk_1.default.gray(`  ... (共 ${lines.length} 行)`));
    }
    const resolvedPath = path.resolve(outputPath);
    if (!autoConfirm) {
        const { confirm } = await inquirer_1.default.prompt([
            {
                type: 'confirm',
                name: 'confirm',
                message: `写入 CLAUDE.md 到 ${resolvedPath}？`,
                default: true,
            },
        ]);
        if (!confirm) {
            console.log(chalk_1.default.yellow('已取消生成'));
            return;
        }
    }
    const spinner = (0, ora_1.default)('正在写入 CLAUDE.md...').start();
    try {
        await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
        await fs.writeFile(resolvedPath, claudeMdContent, 'utf-8');
        spinner.succeed('CLAUDE.md 已生成！');
        console.log(chalk_1.default.green(`\n✓ 完成！祝你编码愉快 🎉`));
        console.log(chalk_1.default.gray(`  文件位置：${resolvedPath}`));
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        spinner.fail(`写入失败：${message}`);
        throw new CLIError(`写入失败：${message}`);
    }
}
// ============================================================
// 主程序
// ============================================================
async function run(docPathArg, options) {
    // SIGINT 信号处理
    process.on('SIGINT', () => {
        console.log('\n已取消操作');
        process.exit(0);
    });
    showBanner();
    // 验证 --output 路径
    validateOutputPath(options.output);
    // 延迟导入核心模块（等 Task #3, #4, #5 实现后可用）
    let DocumentParserImpl;
    let ArchitectureAnalyzerImpl;
    let MCPMatcherImpl;
    let SkillsMatcherImpl;
    let ClaudeMdGeneratorImpl;
    try {
        const coreMod = await Promise.resolve().then(() => __importStar(require('../core/document-parser-impl')));
        DocumentParserImpl = coreMod.DocumentParser;
    }
    catch (err) {
        if (err instanceof Error && 'code' in err && err.code === 'MODULE_NOT_FOUND') {
            throw new CLIError('文档解析模块未实现。请确保 Task #3 已完成。');
        }
        if (options.verbose) {
            console.error(chalk_1.default.gray(`加载文档解析模块时出错：${err instanceof Error ? err.stack || err.message : String(err)}`));
        }
        throw err;
    }
    try {
        const coreMod = await Promise.resolve().then(() => __importStar(require('../core/architecture-analyzer-impl')));
        ArchitectureAnalyzerImpl = coreMod.ArchitectureAnalyzer;
    }
    catch (err) {
        if (err instanceof Error && 'code' in err && err.code === 'MODULE_NOT_FOUND') {
            throw new CLIError('架构分析模块未实现。请确保 Task #3 已完成。');
        }
        if (options.verbose) {
            console.error(chalk_1.default.gray(`加载架构分析模块时出错：${err instanceof Error ? err.stack || err.message : String(err)}`));
        }
        throw err;
    }
    try {
        const matcherMod = await Promise.resolve().then(() => __importStar(require('../matchers/mcp-matcher-impl')));
        MCPMatcherImpl = matcherMod.MCPMatcher;
    }
    catch (err) {
        if (err instanceof Error && 'code' in err && err.code === 'MODULE_NOT_FOUND') {
            throw new CLIError('MCP 匹配模块未实现。请确保 Task #4 已完成。');
        }
        if (options.verbose) {
            console.error(chalk_1.default.gray(`加载 MCP 匹配模块时出错：${err instanceof Error ? err.stack || err.message : String(err)}`));
        }
        throw err;
    }
    try {
        const matcherMod = await Promise.resolve().then(() => __importStar(require('../matchers/skills-matcher-impl')));
        SkillsMatcherImpl = matcherMod.SkillsMatcher;
    }
    catch (err) {
        if (err instanceof Error && 'code' in err && err.code === 'MODULE_NOT_FOUND') {
            throw new CLIError('Skills 匹配模块未实现。请确保 Task #4 已完成。');
        }
        if (options.verbose) {
            console.error(chalk_1.default.gray(`加载 Skills 匹配模块时出错：${err instanceof Error ? err.stack || err.message : String(err)}`));
        }
        throw err;
    }
    try {
        const genMod = await Promise.resolve().then(() => __importStar(require('../generators/claude-md-generator-impl')));
        ClaudeMdGeneratorImpl = genMod.ClaudeMdGenerator;
    }
    catch (err) {
        if (err instanceof Error && 'code' in err && err.code === 'MODULE_NOT_FOUND') {
            throw new CLIError('CLAUDE.md 生成模块未实现。请确保 Task #5 已完成。');
        }
        if (options.verbose) {
            console.error(chalk_1.default.gray(`加载 CLAUDE.md 生成模块时出错：${err instanceof Error ? err.stack || err.message : String(err)}`));
        }
        throw err;
    }
    const autoConfirm = options.yes;
    // Step 1 & 2: 获取文档路径 & 解析
    const docPath = await promptDocumentInput(docPathArg);
    const parser = new DocumentParserImpl();
    const doc = await parseDocument(docPath, parser);
    // Step 3: AI 分析
    const analyzer = new ArchitectureAnalyzerImpl();
    const analysis = await analyzeDocument(doc, analyzer);
    // Step 4: 展示分析结果，选择架构方案
    const selectedArchitecture = await showAnalysisAndSelectArchitecture(analysis, autoConfirm);
    // Step 5: 技术栈选择
    const selectedTechStack = await selectTechStack(analysis.recommendedStack, autoConfirm);
    // Step 6: MCP 推荐
    let selectedMcpServers = [];
    if (options.mcp) {
        const mcpMatcher = new MCPMatcherImpl();
        await mcpMatcher.loadRegistry();
        const partialSelections = {
            architecture: selectedArchitecture,
            techStack: selectedTechStack,
        };
        const recommendedMcp = await mcpMatcher.match(analysis, partialSelections);
        selectedMcpServers = await confirmMcpServers(recommendedMcp, autoConfirm);
    }
    // Step 7: Skills 推荐
    let selectedSkills = [];
    if (options.skills) {
        const skillsMatcher = new SkillsMatcherImpl();
        await skillsMatcher.loadRegistry();
        const partialSelections = {
            architecture: selectedArchitecture,
            techStack: selectedTechStack,
        };
        const recommendedSkills = await skillsMatcher.match(analysis, partialSelections);
        selectedSkills = await confirmSkills(recommendedSkills, autoConfirm);
    }
    // Step 8: 生成 CLAUDE.md
    const generator = new ClaudeMdGeneratorImpl();
    const config = {
        analysis,
        selections: {
            architecture: selectedArchitecture,
            techStack: selectedTechStack,
            mcpServers: selectedMcpServers,
            skills: selectedSkills,
            customConfig: {},
        },
        outputPath: options.output,
        includeMcpConfig: options.mcp,
        includeSkillsConfig: options.skills,
    };
    const spinner = (0, ora_1.default)('正在生成 CLAUDE.md...').start();
    const claudeMdContent = await generator.generate(config);
    spinner.succeed('CLAUDE.md 内容生成完成');
    await previewAndGenerate(claudeMdContent, options.output, autoConfirm);
}
// ============================================================
// Commander 配置
// ============================================================
const program = new commander_1.Command();
program
    .name('claude-project-init')
    .description('AI-powered project initializer - Generate CLAUDE.md from your product doc')
    .version(VERSION, '-V, --version', '显示版本号')
    .argument('[doc-path]', '产品文档路径或 URL')
    .option('-o, --output <path>', '输出路径', './CLAUDE.md')
    .option('-y, --yes', '跳过所有确认（非交互模式）', false)
    .option('--no-mcp', '不匹配 MCP servers')
    .option('--no-skills', '不匹配 Skills')
    .option('--verbose', '启用详细输出', false)
    .helpOption('-h, --help', '显示帮助')
    .action(async (docPath, opts) => {
    const options = {
        input: docPath || '',
        output: opts.output || './CLAUDE.md',
        yes: Boolean(opts.yes),
        verbose: Boolean(opts.verbose),
        mcp: opts.mcp !== false,
        skills: opts.skills !== false,
    };
    try {
        await run(docPath, options);
    }
    catch (err) {
        if (err instanceof CLIError) {
            console.error(chalk_1.default.red(`\n错误：${err.message}`));
            process.exit(err.exitCode);
        }
        const message = err instanceof Error ? err.message : String(err);
        console.error(chalk_1.default.red(`\n未知错误：${message}`));
        if (err instanceof Error && err.stack) {
            console.error(chalk_1.default.gray(err.stack));
        }
        process.exit(1);
    }
});
program.parse();
//# sourceMappingURL=claude-project-init.js.map