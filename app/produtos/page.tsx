"use client";

import Papa from "papaparse";
import {
  useEffect,
  useState,
  ChangeEvent,
  FormEvent,
  useCallback,
} from "react";
import { ProdutoEmbalagem } from "../models/produtos";
import { IoIosSearch, IoMdArrowBack } from "react-icons/io";
import { FiDownload } from "react-icons/fi";
import { toast, Toaster } from "react-hot-toast";
import { CiExport } from "react-icons/ci";
import { LiaFileImportSolid } from "react-icons/lia";

const API = "/api/admin/produtos";
type FormState = Omit<ProdutoEmbalagem, "id">;

export default function ProdutosAdminPage() {
  const [lista, setLista] = useState<ProdutoEmbalagem[]>([]);
  const [listaFiltrada, setListaFiltrada] = useState<ProdutoEmbalagem[]>([]);
  const [busca, setBusca] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [importCount, setImportCount] = useState<number | null>(null);
  const [carregando, setCarregando] = useState(true);

  const [form, setForm] = useState<FormState>({
    produto_codigo: "",
    unidade: "",
    qtd_embalagem: 1,
    ativo: true,
  });

  // ===== LOAD INICIAL =====
  const carregarProdutos = useCallback(async () => {
    try {
      setCarregando(true);
      const res = await fetch("/api/produtos");

      if (!res.ok) throw new Error("Erro ao carregar produtos");

      const data = await res.json();

      if (Array.isArray(data)) {
        setLista(data);
        setListaFiltrada(data);
      }
    } catch (error) {
      toast.error("Erro ao carregar produtos");
      console.error(error);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarProdutos();
  }, [carregarProdutos]);

  // ===== BUSCA =====
  const pesquisar = useCallback(
    (valor: string) => {
      setBusca(valor);

      if (!valor.trim()) {
        setListaFiltrada(lista);
        return;
      }

      const termo = valor.toLowerCase();
      const filtrados = lista.filter(
        (item) =>
          item.produto_codigo.toLowerCase().includes(termo) ||
          item.unidade.toLowerCase().includes(termo),
      );

      setListaFiltrada(filtrados);
    },
    [lista],
  );

  // ===== FORM =====
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value, type, checked } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : name === "qtd_embalagem"
            ? Math.max(1, Number(value) || 1)
            : value,
    }));
  }

  function editar(item: ProdutoEmbalagem) {
    setEditId(item.id);
    setForm({
      produto_codigo: item.produto_codigo,
      unidade: item.unidade,
      qtd_embalagem: item.qtd_embalagem,
      ativo: item.ativo,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function salvar(e: FormEvent) {
    e.preventDefault();

    try {
      const response = await fetch(API, {
        method: editId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_ADMIN_TOKEN}`,
        },
        body: JSON.stringify(editId ? { ...form, id: editId } : form),
      });

      if (!response.ok) throw new Error("Erro ao salvar produto");

      toast.success(
        editId
          ? "Produto atualizado com sucesso!"
          : "Produto cadastrado com sucesso!",
      );

      setForm({
        produto_codigo: "",
        unidade: "",
        qtd_embalagem: 1,
        ativo: true,
      });
      setEditId(null);
      carregarProdutos();
    } catch (error) {
      toast.error("Erro ao salvar produto");
      console.error(error);
    }
  }

  async function excluir(id: string) {
    if (!confirm("Tem certeza que deseja excluir este produto?")) return;

    try {
      const response = await fetch(API, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_ADMIN_TOKEN}`,
        },
        body: JSON.stringify({ id }),
      });

      if (!response.ok) throw new Error("Erro ao excluir produto");

      toast.success("Produto excluído com sucesso!");
      carregarProdutos();
    } catch (error) {
      toast.error("Erro ao excluir produto");
      console.error(error);
    }
  }

  // ===== IMPORTAR CSV MELHORADO =====
  async function importarCSV(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setImportCount(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: ";", // Aceita ponto-e-vírgula
      complete: async (result) => {
        try {
          const data = result.data.map((item: any) => {
            // Mapeia diferentes possíveis nomes de colunas
            const codigo =
              item.produto_codigo ||
              item.codigo ||
              item.código ||
              item["Código"] ||
              item["Código do Produto"] ||
              "";
            const unidade =
              item.unidade || item.Unidade || item["Unidade"] || "";
            const qtd =
              item.qtd_embalagem ||
              item.quantidade ||
              item.Qtd ||
              item["Quantidade"] ||
              item["Quantidade por Embalagem"] ||
              "1";
            const ativo =
              item.ativo ||
              item.Ativo ||
              item.status ||
              item["Status"] ||
              "true";

            return {
              produto_codigo: String(codigo).trim(),
              unidade: String(unidade).trim().toUpperCase(),
              qtd_embalagem: Math.max(1, Number(qtd) || 1),
              ativo: !(
                String(ativo).toLowerCase() === "false" ||
                String(ativo).toLowerCase() === "não" ||
                String(ativo).toLowerCase() === "nao" ||
                ativo === "0" ||
                ativo === "inativo"
              ),
            };
          });

          const validos = data.filter((p) => p.produto_codigo && p.unidade);

          if (!validos.length) {
            toast.error("Planilha inválida ou vazia");
            return;
          }

          const response = await fetch(API, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${process.env.NEXT_PUBLIC_ADMIN_TOKEN}`,
            },
            body: JSON.stringify(validos),
          });

          if (!response.ok) throw new Error("Erro na importação");

          setImportCount(validos.length);
          toast.success(`${validos.length} produtos importados com sucesso!`);
          carregarProdutos();
        } catch (err) {
          toast.error("Erro ao importar planilha");
          console.error(err);
        } finally {
          setUploading(false);
          e.target.value = "";
        }
      },
      error: (error) => {
        toast.error("Erro ao ler arquivo CSV");
        console.error(error);
        setUploading(false);
        e.target.value = "";
      },
    });
  }

  // ===== EXPORTAR CSV MELHORADO =====
  function exportarProdutos() {
    if (lista.length === 0) {
      toast.error("Não há dados para exportar");
      return;
    }

    // Cabeçalhos com nomes em português
    const headers = [
      { key: "produto_codigo", label: "Código do Produto" },
      { key: "unidade", label: "Unidade" },
      { key: "qtd_embalagem", label: "Quantidade por Embalagem" },
      { key: "ativo", label: "Status" },
    ];

    // Converter dados para CSV com ponto-e-vírgula
    const rows = lista.map((item) => [
      `"${item.produto_codigo}"`, // Aspas para evitar problemas
      `"${item.unidade}"`,
      item.qtd_embalagem.toString(),
      item.ativo ? "ATIVO" : "INATIVO",
    ]);

    // Adiciona cabeçalhos
    const headerRow = headers.map((h) => `"${h.label}"`).join(";");
    const csvContent = [headerRow, ...rows.map((row) => row.join(";"))].join(
      "\n",
    );

    // Cria e baixa o arquivo
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `produtos_exportados_${new Date().toISOString().split("T")[0]}.csv`;
    link.click();

    toast.success(`${lista.length} produtos exportados com sucesso!`);
  }

  // ===== EXPORTAR TEMPLATE MELHORADO =====
  function exportarTemplate() {
    // Cabeçalhos com nomes em português
    const headers = [
      "Código do Produto",
      "Unidade",
      "Quantidade por Embalagem",
      "Status",
    ];

    // Exemplos de dados
    const exemplos = [
      ["PROD001", "CX", "1", "ATIVO"],
      ["PROD002", "UN", "12", "ATIVO"],
      ["PROD003", "BD", "6", "INATIVO"],
      ["PROD004", "PC", "24", "ATIVO"],
    ];

    // Monta o CSV com ponto-e-vírgula
    const headerRow = headers.map((h) => `"${h}"`).join(";");
    const exemploRows = exemplos.map((row) =>
      row.map((cell) => `"${cell}"`).join(";"),
    );

    const csvContent = [headerRow, ...exemploRows].join("\n");
    const instructions = [
      "",
      "INSTRUÇÕES:",
      "1. Use ponto-e-vírgula (;) como separador",
      "2. Use ATIVO ou INATIVO na coluna Status",
      "3. Salve como CSV (UTF-8)",
      "4. Para unidade, use: CX, UN, BD, PC, etc.",
    ].join("\n");

    const fullContent = csvContent + instructions;

    const blob = new Blob(["\uFEFF" + fullContent], {
      type: "text/csv;charset=utf-8;",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "template_produtos.csv";
    link.click();

    toast.success("Template baixado com sucesso!");
  }

  function cancelarEdicao() {
    setEditId(null);
    setForm({
      produto_codigo: "",
      unidade: "",
      qtd_embalagem: 1,
      ativo: true,
    });
  }

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 via-white/90 to-gray-50">
      <Toaster position="top-right" />

      <div className="max-w-7xl mx-auto p-4 md:p-6">
        {/* HEADER */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                Regras - Condições de Produtos
              </h1>
              <p className="text-gray-600 mt-2">
                Gerencie as embalagens e condições dos produtos
              </p>
            </div>
            <button
              onClick={() => (window.location.href = "/")}
              className="inline-flex items-center gap-2 px-4 py-3 cursor-pointer bg-white/30 border border-gray-300 rounded-full hover:bg-gray-50 transition-colors text-gray-700 font-medium"
            >
              <IoMdArrowBack size={18} />
              Voltar para página principal
            </button>
          </div>

          {/* STATUS BAR */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 shadow border border-gray-200">
              <p className="text-sm text-gray-600">Total de Produtos</p>
              <p className="text-2xl font-bold text-gray-900">{lista.length}</p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow border border-gray-200">
              <p className="text-sm text-gray-600">Produtos Ativos</p>
              <p className="text-2xl font-bold text-green-600">
                {lista.filter((p) => p.ativo).length}
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow border border-gray-200">
              <p className="text-sm text-gray-600">Produtos Inativos</p>
              <p className="text-2xl font-bold text-red-600">
                {lista.filter((p) => !p.ativo).length}
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow border border-gray-200">
              <p className="text-sm text-gray-600">Exportáveis</p>
              <p className="text-2xl font-bold text-blue-600">{lista.length}</p>
            </div>
          </div>
        </div>

        {/* FORMULÁRIO DE CADASTRO/EDIÇÃO */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-8 space-y-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">
              {editId ? "Editar Produto" : "Cadastrar Novo Produto"}
            </h2>
            {editId && (
              <button
                onClick={cancelarEdicao}
                className="text-sm text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                Cancelar edição
              </button>
            )}
          </div>

          <form onSubmit={salvar} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Código do Produto *
                </label>
                <input
                  name="produto_codigo"
                  placeholder="Ex: PROD001"
                  value={form.produto_codigo}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Unidade *
                </label>
                <input
                  name="unidade"
                  placeholder="Ex: BD, CX, UN"
                  value={form.unidade}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantidade por Embalagem
                </label>
                <input
                  name="qtd_embalagem"
                  type="number"
                  min={1}
                  value={form.qtd_embalagem}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                />
              </div>

              <div className="flex items-center">
                <div className="mt-8">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div className="relative">
                      <input
                        type="checkbox"
                        name="ativo"
                        checked={form.ativo}
                        onChange={handleChange}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-orange-500 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </div>
                    <span className="text-sm font-medium text-gray-700">
                      Produto Ativo
                    </span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="submit"
                className="px-6 py-3 bg-blue-600 cursor-pointer hover:bg-blue-700 text-white font-semibold rounded-full transition-colors shadow-md hover:shadow-lg"
              >
                {editId ? "Atualizar Produto" : "Cadastrar Produto"}
              </button>

              {editId && (
                <button
                  type="button"
                  onClick={cancelarEdicao}
                  className="px-6 py-3 bg-gray-200 cursor-pointer hover:bg-gray-300 text-gray-700 font-semibold rounded-lg transition-colors"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>

        {/* IMPORTAR/EXPORTAR CSV */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6 mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Importar/Exportar Produtos
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                Importe dados em lote ou exporte todos os produtos
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={exportarTemplate}
                className="inline-flex items-center gap-2 px-4 py-3 cursor-pointer bg-orange-600 hover:bg-orange-700 text-white rounded-full transition-colors text-sm font-medium"
              >
                <FiDownload size={16} />
                Baixar Template
              </button>

              <button
                onClick={exportarProdutos}
                disabled={lista.length === 0}
                className={`inline-flex items-center gap-2 px-4 py-3 cursor-pointer rounded-full transition-colors text-sm font-medium ${
                  lista.length === 0
                    ? "bg-gray-400 text-gray-200 cursor-not-allowed"
                    : "bg-green-600 hover:bg-green-700 text-white"
                }`}
              >
                <FiDownload size={16} />
                Exportar Todos ({lista.length})
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-4 items-center">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Importar Arquivo CSV
                </label>
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={importarCSV}
                  disabled={uploading}
                  className="block w-full text-sm text-gray-700 
                  file:mr-4 file:py-3 file:px-4 file:rounded-lg 
                  file:border-0 file:bg-blue-600 file:text-white
                  hover:file:bg-blue-700 file:transition-colors
                  file:cursor-pointer cursor-pointer
                  border border-gray-300 rounded-lg"
                />
              </div>

              <div className="flex items-center gap-4">
                {uploading && (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                    <span className="text-sm text-blue-600 font-medium">
                      Importando...
                    </span>
                  </div>
                )}

                {importCount !== null && (
                  <span className="text-sm text-green-600 font-semibold">
                    ✓ {importCount} produtos importados
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-800 mb-2 flex items-center gap-2">
                  <LiaFileImportSolid />
                  Formato para Importação
                </h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>
                    • Use <strong>ponto-e-vírgula (;)</strong> como separador
                  </li>
                  <li>
                    • Colunas: Código do Produto; Unidade; Quantidade; Status
                  </li>
                  <li>• Status: ATIVO ou INATIVO</li>
                  <li>• Unicode: UTF-8</li>
                  <li>
                    • Exemplo: <code>"PROD001";"CX";"1";"ATIVO"</code>
                  </li>
                </ul>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-800 mb-2 flex items-center gap-2">
                  <CiExport />
                  Formato para Exportação
                </h4>
                <ul className="text-sm text-green-700 space-y-1">
                  <li>
                    • Arquivo gerado: <code>produtos_exportados_DATA.csv</code>
                  </li>
                  <li>• Separador: ponto-e-vírgula (;)</li>
                  <li>• Cabeçalhos em português</li>
                  <li>• Dados entre aspas para segurança</li>
                  <li>• Formato pronto para Excel</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Barra de pesquisa  */}
        <div className="mb-6">
          <div className="relative">
            <IoIosSearch
              className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="text"
              placeholder="Pesquisar por código ou unidade..."
              value={busca}
              onChange={(e) => pesquisar(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-full bg-white shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
            />
            {busca && (
              <button
                onClick={() => pesquisar("")}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            )}
          </div>
          {busca && (
            <p className="text-sm text-gray-600 mt-2">
              {listaFiltrada.length} produto
              {listaFiltrada.length !== 1 ? "s" : ""} encontrado
              {listaFiltrada.length !== 1 ? "s" : ""}
            </p>
          )}
        </div>

        {/* TABELA */}
        <div className="bg-linear-to-r from-gray-50 to-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
          {carregando ? (
            <div className="flex justify-center items-center p-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : listaFiltrada.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg
                  className="w-16 h-16 mx-auto"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <p className="text-gray-500">
                {busca
                  ? "Nenhum produto encontrado para sua pesquisa."
                  : "Nenhum produto cadastrado."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-linear-to-r from-blue-700 to-orange-500 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-5 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                      Código
                    </th>
                    <th className="px-6 py-5 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                      Unidade
                    </th>
                    <th className="px-6 py-5 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                      Quantidade
                    </th>
                    <th className="px-6 py-5 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-5 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {listaFiltrada.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {item.produto_codigo}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {item.unidade}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {item.qtd_embalagem}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                            item.ativo
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {item.ativo ? "Ativo" : "Inativo"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => editar(item)}
                            className="inline-flex items-center cursor-pointer px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700  text-sm font-medium transition-colors"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => excluir(item.id)}
                            className="inline-flex items-center cursor-pointer px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-medium transition-colors"
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* FOOTER - informações */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>
            Total: {lista.length} produto{lista.length !== 1 ? "s" : ""} •
            Ativos: {lista.filter((p) => p.ativo).length} • Inativos:{" "}
            {lista.filter((p) => !p.ativo).length}
          </p>
        </div>
      </div>
    </div>
  );
}
