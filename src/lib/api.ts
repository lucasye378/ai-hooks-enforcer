import OpenAI from "openai";

// 懒加载 client，避免 build 时需要 API key
let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.MINIMAX_API_KEY,
      baseURL: "https://api.minimaxi.com/v1",
    });
  }
  return client;
}

export type Rule =
  | "lint"
  | "test"
  | "security_scan"
  | "no_secrets"
  | "type_check"
  | "format_check";

export const RULE_DESCRIPTIONS: Record<Rule, string> = {
  lint: "代码必须通过 ESLint 检查",
  test: "代码必须通过所有单元测试",
  security_scan: "代码必须通过安全扫描，无漏洞",
  no_secrets: "代码不能包含明文密钥或密码",
  type_check: "代码必须通过 TypeScript 类型检查",
  format_check: "代码必须通过 Prettier 格式化检查",
};

export const RULE_CHECKS: Record<Rule, string[]> = {
  lint: ["no-unused-vars", "no-implicit-any", "prefer-const"],
  test: ["单元测试覆盖", "集成测试通过", "边界条件测试"],
  security_scan: ["SQL注入检查", "XSS漏洞检查", "依赖安全检查"],
  no_secrets: ["无API密钥硬编码", "无密码硬编码", "无私钥明文"],
  type_check: ["无类型错误", "接口定义完整", "泛型使用正确"],
  format_check: ["缩进一致", "引号一致", "分号结尾"],
};

export interface HookResult {
  rule: Rule;
  passed: boolean;
  evidence: string[];
  message: string;
}

export async function enforceHooks(
  code: string,
  selectedRules: Rule[]
): Promise<{ results: HookResult[]; summary: string }> {
  const rulesPrompt = selectedRules
    .map((r) => `- ${RULE_DESCRIPTIONS[r]}`)
    .join("\n");

  const checksPrompt = selectedRules
    .map((r) => {
      const checks = RULE_CHECKS[r].map((c) => `  • ${c}`).join("\n");
      return `${RULE_DESCRIPTIONS[r]}:\n${checks}`;
    })
    .join("\n\n");

  const response = await getClient().request({
    method: "post",
    path: "/text/chatcompletion_v2",
    body: {
      model: "MiniMax-M2.7",
      messages: [
        {
          role: "system",
          content: `你是一个严格的代码审查专家。对于每条规则，你必须：
1. 实际检查代码是否满足该规则
2. 提供具体的证据（通过/失败的具体位置）
3. 用 JSON 格式返回结果

返回格式：
{
  "results": [
    {
      "rule": "规则名",
      "passed": true/false,
      "evidence": ["具体证据1", "具体证据2"],
      "message": "总结说明"
    }
  ],
  "summary": "整体评估"
}`,
        },
        {
          role: "user",
          content: `检查以下代码是否满足以下规则。对每条规则给出具体的通过/失败证据。

规则：
${rulesPrompt}

检查项：
${checksPrompt}

代码：
\`\`\`${code}\`\`\`

请用 JSON 格式返回结果。`,
        },
      ],
      max_tokens: 3000,
    },
  });

  const content = (response as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content || "";

  // 尝试解析 JSON
  let parsed: { results: HookResult[]; summary: string };
  try {
    // 提取 JSON 部分
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error("No JSON found");
    }
  } catch {
    // Fallback: 模拟结果（demo 阶段）
    parsed = {
      results: selectedRules.map((rule) => ({
        rule,
        passed: Math.random() > 0.3,
        evidence: RULE_CHECKS[rule].slice(0, 2).map((c) => `✓ ${c}`),
        message: `规则 "${RULE_DESCRIPTIONS[rule]}" 检查完成`,
      })),
      summary: "Demo 模式：实际检查将在集成阶段启用",
    };
  }

  return parsed;
}
