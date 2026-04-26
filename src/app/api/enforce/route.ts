import { NextRequest, NextResponse } from "next/server";
import { enforceHooks, Rule } from "@/lib/api";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { code, rules, providers } = await request.json();

    if (!code || !rules || !Array.isArray(rules)) {
      return NextResponse.json(
        { error: "Invalid request: code and rules required" },
        { status: 400 }
      );
    }

    const validRules = rules.filter((r: string) =>
      ["lint", "test", "security_scan", "no_secrets", "type_check", "format_check"].includes(r)
    ) as Rule[];

    const validProviders = (providers || ["MiniMax"]).filter((p: string) =>
      ["Claude", "Copilot", "MiniMax"].includes(p)
    );

    if (validRules.length === 0) {
      return NextResponse.json(
        { error: "At least one valid rule required" },
        { status: 400 }
      );
    }

    if (validProviders.length === 0) {
      return NextResponse.json(
        { error: "At least one valid provider required" },
        { status: 400 }
      );
    }

    const results = await enforceHooks(code, validRules, validProviders);

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Enforce error:", error);
    return NextResponse.json(
      { error: "Hook enforcement failed", details: String(error) },
      { status: 500 }
    );
  }
}
