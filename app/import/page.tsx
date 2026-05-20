import Link from "next/link";
import { importKnowledgeFile } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ imported?: string; error?: string }> }) {
  const params = await searchParams;

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-line bg-white p-5 shadow-soft">
        <h1 className="text-2xl font-bold">导图一键导入</h1>
        <p className="mt-2 text-sm text-slate-600">
          上传现成思维导图或资料文件，系统会自动识别节点内容，并归档到知识库分类里。
        </p>
      </section>

      <section className="grid gap-6 lg:grid-cols-[420px_1fr]">
        <form action={importKnowledgeFile} className="rounded-lg border border-line bg-white p-5 shadow-soft">
          <h2 className="text-xl font-bold">上传文件</h2>
          <p className="mt-2 text-sm text-slate-600">支持 .xmind、.mm、.xml、.md、.txt、.json。</p>
          <div className="mt-5">
            <label className="label">选择思维导图或资料文件</label>
            <input name="file" type="file" accept=".xmind,.mm,.xml,.md,.txt,.json" className="field" required />
          </div>
          <button className="btn mt-4">上传并自动归档</button>
          {params.imported ? (
            <div className="mt-4 rounded-md border border-leaf/30 bg-leaf/10 p-3 text-sm text-ink">
              已成功归档 {params.imported} 条知识内容。你可以去 <Link className="font-semibold text-brand" href="/knowledge">知识库</Link> 查看和编辑。
            </div>
          ) : null}
          {params.error ? <p className="mt-4 text-sm text-coral">没有读取到文件，请重新选择后再上传。</p> : null}
        </form>

        <div className="rounded-lg border border-line bg-white p-5 shadow-soft">
          <h2 className="text-xl font-bold">系统会怎样分析</h2>
          <div className="mt-4 grid gap-3 text-sm text-slate-700">
            <p className="rounded-md bg-paper p-3">包含“业务、服务、案例、站点、方案”的节点，会归档为业务介绍。</p>
            <p className="rounded-md bg-paper p-3">包含“接单、下单、流程、周期、资料、交付”的节点，会归档为接单规则。</p>
            <p className="rounded-md bg-paper p-3">包含“售后、退款、赔付、异常、投诉”的节点，会归档为售后规则。</p>
            <p className="rounded-md bg-paper p-3">包含“话术、回复、私信、评论、沟通、邀约”的节点，会归档为客户话术。</p>
            <p className="rounded-md bg-paper p-3">包含“价格、报价、费用、套餐、付款”的节点，会归档为价格说明。</p>
            <p className="rounded-md bg-paper p-3">包含“风控、敏感、违规、禁词”和内置敏感词的节点，会归档为风控词库。</p>
          </div>
        </div>
      </section>
    </div>
  );
}
