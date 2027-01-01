export interface Experience {
  role: { en: string; "zh-CN": string };
  company: string | { en: string; "zh-CN": string };
  /** First and last month, as "YYYY-MM". No `end` means the role is current. */
  start: string;
  end?: string;
  description: { en: string[]; "zh-CN": string[] };
  tags: string[];
}

export const experiences: Experience[] = [
  {
    role: { en: "Platform Engineer", "zh-CN": "平台工程师" },
    company: { en: "Tech consultancy, Paris", "zh-CN": "技术咨询公司，巴黎" },
    start: "2026-12",
    description: {
      en: [
        "Platform engineering consultant building internal developer platforms on Kubernetes and the cloud.",
        "Bringing agentic workflows into the software development lifecycle (agentic SDLC), from AI-assisted development to automated review and delivery pipelines.",
      ],
      "zh-CN": [
        "平台工程顾问，在 Kubernetes 和云上构建内部开发者平台。",
        "将智能体（agentic）工作流引入软件开发生命周期（agentic SDLC），涵盖 AI 辅助开发、自动化评审与交付流水线。",
      ],
    },
    tags: ["Kubernetes", "Platform Engineering", "Agentic SDLC", "AI-assisted Development"],
  },
  {
    role: { en: "Career break", "zh-CN": "间隔年" },
    company: { en: "Travelling in Asia", "zh-CN": "在亚洲旅行" },
    start: "2025-09",
    end: "2026-11",
    description: {
      en: [
        "Eight months in mainland China and Hong Kong, two in Japan, two in Taiwan.",
        "Started learning Mandarin, now preparing for HSK 3.",
        "Earned AWS Solutions Architect – Professional (September 2026).",
      ],
      "zh-CN": [
        "中国大陆和香港八个月，日本两个月，台湾两个月。",
        "开始学普通话，目前备考 HSK 三级。",
        "考取 AWS 解决方案架构师专业级认证（2026 年 9 月）。",
      ],
    },
    tags: [],
  },
  {
    role: { en: "Senior DevOps", "zh-CN": "高级 DevOps 工程师" },
    company: "BforBank (Credit Agricole Group)",
    start: "2024-02",
    end: "2025-08",
    description: {
      en: [
        "Automated the upgrade and stability certification of the bank's self-managed GitLab, removing downtime from the upgrade cycle.",
        "Built a self-service GitLab CI/CD catalog used by 12 development teams across Java, Python, Node.js and Go.",
        "Rolled out RenovateBot across ~800 repositories to keep internal dependencies up to date.",
        "Refactored infrastructure pipeline templating so every environment is generated from a single repository.",
        "Led infrastructure and CI/CD failure scenarios in company-wide GameDays to test incident response and expose weaknesses.",
        "Contributed upstream to GitLab (Cloud Storage encryption fix for self-managed installations) and RenovateBot (global Maven/Gradle dependency support).",
      ],
      "zh-CN": [
        "自动化银行自托管 GitLab 的升级和稳定性认证，消除升级周期中的停机时间。",
        "构建了自助式 GitLab CI/CD 组件目录，供 12 个使用 Java、Python、Node.js 和 Go 的开发团队使用。",
        "在约 800 个代码仓库中推广 RenovateBot，保持内部依赖项的持续更新。",
        "重构基础设施流水线模板，使每个环境都从单一代码仓库生成。",
        "在全公司 GameDay 演练中主导基础设施和 CI/CD 故障场景，测试事故响应并发现薄弱环节。",
        "向上游的 GitLab（修复自托管实例的 Cloud Storage 加密问题）和 RenovateBot（全局 Maven/Gradle 依赖支持）贡献代码。",
      ],
    },
    tags: ["Google Cloud", "Kubernetes", "GitLab CI/CD", "FluxCD", "Google Config Connector", "Crossplane", "Terraform", "Go", "Bash"],
  },
  {
    role: { en: "Senior Cloud Engineer", "zh-CN": "高级云工程师" },
    company: "Devoteam Google Cloud Partner",
    start: "2021-02",
    end: "2023-11",
    description: {
      en: [
        "Rebuilt the GCP and Kubernetes architecture of a major French e-commerce company and led the migration of all its services to new GKE clusters and a service mesh.",
        "Designed and implemented Kubernetes landing zones on Google Cloud for clients, leading the architecture workshops.",
        "Designed a disaster recovery plan (RTO 1 day, RPO 1 hour) that enabled a startup client's ISO 27001 certification.",
        "Trained 100+ engineers as a Google Cloud and Linux Foundation authorized trainer.",
        "Built open-source tooling to manage private Terraform module registries, and worked with Pre-Sales on the service catalog.",
      ],
      "zh-CN": [
        "重建了法国某大型电商公司的 GCP 和 Kubernetes 架构，并主导将其所有服务迁移到新的 GKE 集群和服务网格。",
        "为客户设计和实施 Google Cloud 上的 Kubernetes landing zone，主持架构研讨会。",
        "设计灾难恢复计划（RTO 1 天，RPO 1 小时），助力初创客户通过 ISO 27001 认证。",
        "作为 Google Cloud 和 Linux Foundation 授权讲师，培训了 100 余名工程师。",
        "构建用于管理私有 Terraform 模块注册表的开源工具，并参与售前服务目录工作。",
      ],
    },
    tags: ["Google Cloud", "GKE", "Terraform", "ArgoCD", "Istio", "LinkerD", "Kyverno", "Traefik", "Prometheus", "Grafana", "ELK"],
  },
];
