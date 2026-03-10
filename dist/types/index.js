"use strict";
// ============================================================
// claude-project-init - Core Type Definitions
// ============================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.TechStackCategory = exports.ComplexityLevel = exports.DocumentFormat = exports.ProjectType = void 0;
/**
 * 项目类型枚举
 */
var ProjectType;
(function (ProjectType) {
    ProjectType["Web"] = "web";
    ProjectType["Mobile"] = "mobile";
    ProjectType["CLI"] = "cli";
    ProjectType["API"] = "api";
    ProjectType["Library"] = "library";
    ProjectType["FullStack"] = "fullstack";
    ProjectType["Other"] = "other";
})(ProjectType || (exports.ProjectType = ProjectType = {}));
/**
 * 文档来源格式
 */
var DocumentFormat;
(function (DocumentFormat) {
    DocumentFormat["Markdown"] = "markdown";
    DocumentFormat["PDF"] = "pdf";
    DocumentFormat["HTML"] = "html";
    DocumentFormat["PlainText"] = "plaintext";
})(DocumentFormat || (exports.DocumentFormat = DocumentFormat = {}));
/**
 * 复杂度等级
 */
var ComplexityLevel;
(function (ComplexityLevel) {
    ComplexityLevel["Simple"] = "simple";
    ComplexityLevel["Medium"] = "medium";
    ComplexityLevel["Complex"] = "complex";
    ComplexityLevel["Enterprise"] = "enterprise";
})(ComplexityLevel || (exports.ComplexityLevel = ComplexityLevel = {}));
// ============================================================
// 技术栈相关
// ============================================================
/**
 * 技术栈类别
 */
var TechStackCategory;
(function (TechStackCategory) {
    TechStackCategory["Frontend"] = "frontend";
    TechStackCategory["Backend"] = "backend";
    TechStackCategory["Database"] = "database";
    TechStackCategory["Deployment"] = "deployment";
    TechStackCategory["Testing"] = "testing";
})(TechStackCategory || (exports.TechStackCategory = TechStackCategory = {}));
//# sourceMappingURL=index.js.map