# Local Excel AI Agent

一个面向个人咨询顾问和本地办公场景的 Excel 操作代理。

它连接 Ollama 等本地模型，但产品目标不是提供聊天、AI 公式或操作建议，而是在用户确认后，稳定地创建和修改可交付的 Excel 工作簿，包括数据表、公式、格式、透视表、图表和打印设置。

> 当前状态：阶段 0 的平台无关 Agent Core 原型已完成（计划校验、透视分析编译、事务回滚、Ollama 结构化规划及 UT）。Windows VSTO/COM Host 需在 Windows 开发环境中继续实现和验证。

## 核心原则

- **交付结果，而不是提供辅助**：用户描述目标，代理负责实际完成工作簿。
- **本地优先**：工作簿内容和模型推理默认留在本机或用户控制的内网。
- **平台原生**：优先为每个平台选择合适的 Excel 集成方式和交互体验，不以复用同一套 UI 为目标。
- **模型负责理解，软件负责正确**：模型生成受约束的计划；计算、执行、验证和回滚由确定性代码完成。
- **先确认，后执行**：大范围修改必须展示影响范围并由用户批准。
- **稳定性可重复验证**：使用固定工作簿、场景和模型矩阵反复运行，而不是依赖演示效果。

## 第一阶段

第一阶段面向 Windows 桌面版 Excel：

- 使用 C# VSTO/COM 深度操作 Excel 原生对象模型。
- 连接本机 Ollama，优先适配约 4B 的小模型。
- 从少量但完整的工作流开始：建立规范数据表、创建透视分析、生成可交付报告。
- 建立事务式执行、变更预览、结果校验和失败回滚。

是否以及何时支持 macOS，将由 Windows 版本的产品验证结果决定。未来客户端仍应针对平台定制，共享的是行为契约、操作协议、技能定义和测试规范，而不是强制共享实现。

## 当前原型

- `src/agent-core`：平台无关的 Node ESM 核心；只生成、校验和编译受版本控制的操作计划，不直接操作 Excel。
- `build_pivot_analysis`：已覆盖本地 Ollama 的结构化计划、批准范围验证、原子操作编译与失败逆序回滚。
- `tests/agent-core`：18 个无需真实 Ollama、网络或 Excel 的单元测试。

请先按[开发准备](docs/development/setup.md)配置环境；Windows VSTO Host 的构建和 Excel 集成验证必须在 Windows 上进行。

## 文档

- [文档索引](docs/README.md)
- [产品愿景](docs/vision/vision.md)
- [产品 Idea](docs/product/product-idea.md)
- [技术路线](docs/architecture/technical-roadmap.md)
- [稳定性测试策略](docs/quality/test-strategy.md)
- [开发准备](docs/development/setup.md)

English documentation: [README_en.md](README_en.md)
