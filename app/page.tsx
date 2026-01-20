import Link from "next/link";
import { FaChrome } from "react-icons/fa";

export default function Home() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-linear-to-br from-black via-gray-700 to-black text-white px-4 py-8">
      {/* Background decorativo - ajustado para mobile */}
      <div className="absolute -top-20 -right-20 h-64 w-64 md:-top-40 md:-right-40 md:h-96 md:w-96 rounded-full bg-blue-600/20 blur-3xl" />
      <div className="absolute -bottom-20 -left-20 h-64 w-64 md:-bottom-40 md:-left-40 md:h-96 md:w-96 rounded-full bg-orange-500/20 blur-3xl" />

      {/* Grid sutil - ajustado para mobile */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-size-[80px_80px] md:bg-size-[160px_160px] opacity-30" />

      {/* Card principal - ajustado para responsividade */}
      <div className="relative z-10 w-full max-w-4xl rounded-3xl border border-white/10 bg-white/5 p-6 md:p-8 lg:p-12 shadow-2xl backdrop-blur-xl mx-4">
        {/* Header */}
        <div className="mb-6 md:mb-8 lg:mb-10 text-center">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight bg-linear-to-r from-white via-gray-200 to-white bg-clip-text text-transparent">
            MK Pulis Distribuidora
          </h1>
          <p className="mt-2 md:mt-3 text-xs sm:text-sm text-gray-400">
            Extensão inteligente • Versão 2.1.0
          </p>
        </div>

        {/* Descrição */}
        <div className="mb-8 md:mb-10 lg:mb-12 space-y-3 md:space-y-4 text-center">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-200 flex flex-col sm:flex-row items-center gap-2 justify-center">
            <span className="flex items-center gap-x-2">
              <FaChrome />
            </span>
            <span>Gerenciador da Extensão</span>
          </h2>
          <p className="mx-auto text-base sm:text-lg leading-relaxed text-gray-400 max-w-full sm:max-w-xl md:max-w-2xl px-2">
            Ferramenta inteligente para análise de produtos no{" "}
            <span className="font-semibold text-blue-600">ERP Olist</span>.
            Otimize a conferência de estoque, acompanhe vendas, valide compras e
            tome decisões com mais rapidez e segurança.
          </p>
        </div>

        {/* Ações - melhorado para mobile */}
        <div className="grid gap-4 sm:gap-5 md:gap-6 w-full max-w-md mx-auto">
          <Link
            href="/produtos"
            className="group relative flex items-center justify-center gap-3 rounded-full bg-linear-to-r from-blue-600 to-blue-500 px-6 py-3 md:px-8 md:py-4 text-base md:text-lg font-bold shadow-xl transition-all hover:scale-[1.02] hover:shadow-2xl w-full"
          >
            <span className="absolute inset-0 rounded-full bg-white/10 opacity-0 transition group-hover:opacity-100" />
            Gerenciar Produtos
            <span className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </Link>

          <Link
            href="/condicao"
            className="group relative flex items-center justify-center gap-3 rounded-full bg-linear-to-r from-orange-500 to-orange-600 px-6 py-3 md:px-8 md:py-4 text-base md:text-lg font-bold shadow-xl transition-all hover:scale-[1.02] hover:shadow-2xl w-full"
          >
            <span className="absolute inset-0 rounded-full bg-white/10 opacity-0 transition group-hover:opacity-100" />
            Regras de Condições
            <span className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>

        {/* Footer */}
        <div className="mt-8 md:mt-10 lg:mt-14 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} MK Distribuidora · Uso interno
        </div>
      </div>
    </main>
  );
}
