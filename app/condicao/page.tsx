"use client";

import {
  useEffect,
  useState,
  ChangeEvent,
  FormEvent,
  useCallback,
} from "react";
import { Condicao } from "../models/condicao";
import {
  IoMdAdd,
  IoMdRefresh,
  IoMdSearch,
  IoMdClose,
  IoMdDownload,
  IoMdCalendar,
  IoMdCard,
  IoMdCheckmarkCircle,
  IoMdCloseCircle,
  IoMdArrowBack,
} from "react-icons/io";
import {
  FiEdit2,
  FiTrash2,
  FiCheck,
  FiX,
  FiDollarSign,
  FiCreditCard,
} from "react-icons/fi";
import { toast, Toaster } from "react-hot-toast";

type FormState = {
  condicao: string;
  valor_minimo: number;
  dias: string;
  tipo: string;
  ativo: boolean;
};

// Extend the Condicao type to include timestamps
type CondicaoCompleta = Condicao & {
  created_at?: string;
  updated_at?: string;
};

const API = "/api/admin/condicoes";

export default function AdminPage() {
  const [lista, setLista] = useState<CondicaoCompleta[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [exportando, setExportando] = useState(false);

  const [form, setForm] = useState<FormState>({
    condicao: "",
    valor_minimo: 0,
    dias: "",
    tipo: "",
    ativo: true,
  });

  const [editId, setEditId] = useState<string | null>(null);

  // Carregar condições
  const carregarCondicoes = useCallback(async () => {
    try {
      setCarregando(true);
      const res = await fetch("/api/condicoes");

      if (!res.ok) throw new Error("Erro ao carregar condições");

      const data = await res.json();
      setLista(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Erro ao carregar condições");
      console.error(error);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarCondicoes();
  }, [carregarCondicoes]);

  // Handler para mudanças no form
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const { name, value, type } = e.target;
    const target = e.target as HTMLInputElement;

    setForm((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? target.checked
          : name === "valor_minimo"
          ? Math.max(0, Number(value) || 0)
          : value,
    }));
  }

  // Abrir modal para nova condição
  function abrirModalNovo() {
    setEditId(null);
    setForm({
      condicao: "",
      valor_minimo: 0,
      dias: "",
      tipo: "",
      ativo: true,
    });
    setModalAberto(true);
  }

  // Abrir modal para editar
  function abrirModalEditar(item: CondicaoCompleta) {
    setEditId(item.id);
    setForm({
      condicao: item.condicao,
      valor_minimo: item.valor_minimo,
      dias: item.dias.join(", "),
      tipo: item.tipo.join(", "),
      ativo: item.ativo,
    });
    setModalAberto(true);
  }

  // Fechar modal
  function fecharModal() {
    setModalAberto(false);
    // Reset após animação
    setTimeout(() => {
      setEditId(null);
      setForm({
        condicao: "",
        valor_minimo: 0,
        dias: "",
        tipo: "",
        ativo: true,
      });
    }, 300);
  }

  // Salvar condição
  async function salvar(e: FormEvent) {
    e.preventDefault();

    try {
      setSalvando(true);

      // Validação básica
      if (!form.condicao.trim()) {
        toast.error("Nome da condição é obrigatório");
        return;
      }

      if (!form.dias.trim()) {
        toast.error("Dias de vencimento são obrigatórios");
        return;
      }

      if (!form.tipo.trim()) {
        toast.error("Tipos de pagamento são obrigatórios");
        return;
      }

      // Parse dos arrays
      const diasArray = form.dias
        .split(",")
        .map((d) => parseInt(d.trim()))
        .filter((d) => !isNaN(d) && d > 0);

      const tipoArray = form.tipo
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0);

      if (diasArray.length === 0) {
        toast.error("Informe pelo menos um dia válido");
        return;
      }

      if (tipoArray.length === 0) {
        toast.error("Informe pelo menos um tipo de pagamento válido");
        return;
      }

      const payload = {
        condicao: form.condicao.trim(),
        valor_minimo: form.valor_minimo,
        dias: diasArray,
        tipo: tipoArray,
        ativo: form.ativo,
      };

      const response = await fetch(API, {
        method: editId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_ADMIN_TOKEN}`,
        },
        body: JSON.stringify(editId ? { ...payload, id: editId } : payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erro ao salvar condição");
      }

      toast.success(
        editId
          ? "Condição atualizada com sucesso!"
          : "Condição cadastrada com sucesso!"
      );

      // Fechar modal e recarregar
      fecharModal();
      carregarCondicoes();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Erro desconhecido";
      toast.error(`Erro: ${errorMessage}`);
      console.error(error);
    } finally {
      setSalvando(false);
    }
  }

  // Excluir condição
  async function excluir(id: string) {
    if (!confirm("Tem certeza que deseja excluir esta condição?")) return;

    try {
      const response = await fetch(API, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_ADMIN_TOKEN}`,
        },
        body: JSON.stringify({ id }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erro ao excluir condição");
      }

      toast.success("Condição excluída com sucesso!");
      carregarCondicoes();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Erro desconhecido";
      toast.error(`Erro: ${errorMessage}`);
      console.error(error);
    }
  }

  // Exportar para Excel/CSV
  async function exportarDados() {
    try {
      setExportando(true);

      const dadosParaExportar = lista.map((item) => ({
        ID: item.id,
        Condição: item.condicao,
        "Valor Mínimo (R$)": item.valor_minimo,
        "Dias de Vencimento": item.dias.join(", "),
        "Tipos de Pagamento": item.tipo.join(", "),
        Status: item.ativo ? "Ativo" : "Inativo",
        "Data de Criação": item.created_at
          ? new Date(item.created_at).toLocaleDateString("pt-BR")
          : "",
        "Última Atualização": item.updated_at
          ? new Date(item.updated_at).toLocaleDateString("pt-BR")
          : "",
      }));

      // Converter para CSV
      const headers = Object.keys(dadosParaExportar[0] || {});
      const csvRows = [
        headers.join(","),
        ...dadosParaExportar.map((row) =>
          headers
            .map((header) => {
              const cell = row[header as keyof typeof row];
              const escaped = ("" + cell).replace(/"/g, '""');
              return `"${escaped}"`;
            })
            .join(",")
        ),
      ];

      const csvContent = csvRows.join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");

      const timestamp = new Date().toISOString().split("T")[0];
      link.href = URL.createObjectURL(blob);
      link.download = `condicoes-pagamento_${timestamp}.csv`;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success("Dados exportados com sucesso!");
    } catch (error) {
      toast.error("Erro ao exportar dados");
      console.error(error);
    } finally {
      setExportando(false);
    }
  }

  // Adicionar tipo sugerido
  function adicionarTipoSugerido(tipo: string) {
    const tiposAtuais = form.tipo
      ? form.tipo
          .split(",")
          .map((t) => t.trim())
          .filter((t) => t.length > 0)
      : [];

    if (!tiposAtuais.includes(tipo)) {
      const novosTipos = [...tiposAtuais, tipo];
      setForm((prev) => ({
        ...prev,
        tipo: novosTipos.join(", "),
      }));
    }
  }

  // Remover tipo
  function removerTipo(tipoParaRemover: string) {
    const tiposAtuais = form.tipo
      ? form.tipo
          .split(",")
          .map((t) => t.trim())
          .filter((t) => t.length > 0)
      : [];

    const novosTipos = tiposAtuais.filter((t) => t !== tipoParaRemover);
    setForm((prev) => ({
      ...prev,
      tipo: novosTipos.join(", "),
    }));
  }

  // Adicionar dia sugerido
  function adicionarDiaSugerido(dia: number) {
    const diasAtuais = form.dias
      ? form.dias
          .split(",")
          .map((d) => d.trim())
          .filter((d) => d.length > 0)
      : [];

    const diaStr = dia.toString();
    if (!diasAtuais.includes(diaStr)) {
      const novosDias = [...diasAtuais, diaStr];
      setForm((prev) => ({
        ...prev,
        dias: novosDias.join(", "),
      }));
    }
  }

  // Remover dia
  function removerDia(diaParaRemover: string) {
    const diasAtuais = form.dias
      ? form.dias
          .split(",")
          .map((d) => d.trim())
          .filter((d) => d.length > 0)
      : [];

    const novosDias = diasAtuais.filter((d) => d !== diaParaRemover);
    setForm((prev) => ({
      ...prev,
      dias: novosDias.join(", "),
    }));
  }

  // Filtrar por busca
  const listaFiltrada = busca.trim()
    ? lista.filter(
        (item) =>
          item.condicao.toLowerCase().includes(busca.toLowerCase()) ||
          item.tipo.some((t) => t.toLowerCase().includes(busca.toLowerCase()))
      )
    : lista;

  // Formatar valor monetário
  function formatarValor(valor: number): string {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
    }).format(valor);
  }

  // Formatar data
  function formatarData(dataString?: string): string {
    if (!dataString) return "N/A";
    return new Date(dataString).toLocaleDateString("pt-BR");
  }

  // Tipos de pagamento sugeridos
  const tiposSugeridos = [
    "Boleto",
    "PIX",
    "Cartão de Crédito",
    "Cartão de Débito",
    "Transferência Bancária",
    "Dinheiro",
    "Cheque",
  ];

  // Dias sugeridos
  const diasSugeridos = [7, 14, 21, 28, 30, 45, 60, 90];

  // Obter tipos atuais do form
  const tiposAtuais = form.tipo
    ? form.tipo
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t.length > 0)
    : [];

  // Obter dias atuais do form
  const diasAtuais = form.dias
    ? form.dias
        .split(",")
        .map((d) => d.trim())
        .filter((d) => d.length > 0)
    : [];

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-gray-100">
      <Toaster position="top-right" />

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-4 md:p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                Condições de Pagamento
              </h1>
              <p className="text-gray-600">
                Gerencie todas as condições de pagamento da empresa
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-linear-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white rounded-full cursor-pointer transition-all font-medium shadow-sm hover:shadow-md"
              >
                Voltar ao Painel
              </a>
              <button
                onClick={exportarDados}
                disabled={exportando || lista.length === 0}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 cursor-pointer text-white rounded-full transition-all font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-md"
              >
                {exportando ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Exportando...
                  </>
                ) : (
                  <>
                    <IoMdDownload size={18} />
                    Exportar CSV
                  </>
                )}
              </button>

              <button
                onClick={carregarCondicoes}
                disabled={carregando}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 rounded-full cursor-pointer transition-all font-medium shadow-sm disabled:opacity-50 hover:shadow-md"
              >
                <IoMdRefresh
                  size={18}
                  className={carregando ? "animate-spin" : ""}
                />
                Atualizar
              </button>

              <button
                onClick={abrirModalNovo}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-linear-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-full cursor-pointer transition-all font-medium shadow-sm hover:shadow-md"
              >
                <IoMdAdd size={20} />
                Nova Condição
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-linear-to-br from-white to-gray-50 rounded-xl p-5 shadow border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <IoMdCard className="text-blue-600 text-xl" />
                </div>
                <p className="text-sm text-gray-600">Total de Condições</p>
              </div>
              <p className="text-2xl font-bold text-gray-900">{lista.length}</p>
            </div>

            <div className="bg-linear-to-br from-white to-gray-50 rounded-xl p-5 shadow border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-green-100 rounded-lg">
                  <IoMdCheckmarkCircle className="text-green-600 text-xl" />
                </div>
                <p className="text-sm text-gray-600">Condições Ativas</p>
              </div>
              <p className="text-2xl font-bold text-green-600">
                {lista.filter((p) => p.ativo).length}
              </p>
            </div>

            <div className="bg-linear-to-br from-white to-gray-50 rounded-xl p-5 shadow border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-red-100 rounded-lg">
                  <IoMdCloseCircle className="text-red-600 text-xl" />
                </div>
                <p className="text-sm text-gray-600">Condições Inativas</p>
              </div>
              <p className="text-2xl font-bold text-red-600">
                {lista.filter((p) => !p.ativo).length}
              </p>
            </div>

            <div className="bg-linear-to-br from-white to-gray-50 rounded-xl p-5 shadow border border-gray-200 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <FiDollarSign className="text-purple-600 text-xl" />
                </div>
                <p className="text-sm text-gray-600">Média Valor Mínimo</p>
              </div>
              <p className="text-2xl font-bold text-blue-600">
                {formatarValor(
                  lista.length > 0
                    ? lista.reduce((acc, item) => acc + item.valor_minimo, 0) /
                        lista.length
                    : 0
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <IoMdSearch
              className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="text"
              placeholder="Buscar por nome da condição ou tipo de pagamento..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="w-full pl-12 pr-10 py-3.5 border border-gray-300 rounded-full bg-white shadow-sm  focus:none  transition-all placeholder-gray-500"
            />
            {busca && (
              <button
                onClick={() => setBusca("")}
                className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
              >
                <IoMdClose size={20} />
              </button>
            )}
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-250">
              <thead className="bg-linear-to-r from-blue-500 to-orange-500 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                    Condição
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                    Valor Mínimo
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                    Dias
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                    Tipos
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                    Última Atualização
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-100 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-200">
                {carregando ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
                        <p className="text-gray-600">Carregando condições...</p>
                      </div>
                    </td>
                  </tr>
                ) : listaFiltrada.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <div className="text-gray-300">
                          <svg
                            className="w-16 h-16 mx-auto"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1}
                              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                            />
                          </svg>
                        </div>
                        <p className="text-gray-500 text-lg font-medium">
                          {busca
                            ? "Nenhuma condição encontrada"
                            : "Nenhuma condição cadastrada"}
                        </p>
                        <p className="text-gray-400 text-sm">
                          {busca
                            ? "Tente buscar por outros termos"
                            : "Clique em 'Nova Condição' para começar"}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  listaFiltrada.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50/50 transition-colors group"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-2 h-2 mt-2 rounded-full shrink-0 ${
                              item.ativo ? "bg-green-500" : "bg-red-500"
                            }`}
                          ></div>
                          <div>
                            <div className="font-semibold text-gray-900">
                              {item.condicao}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              ID: {item.id.substring(0, 8)}...
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="text-gray-900 font-medium">
                          {formatarValor(item.valor_minimo)}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          Valor mínimo
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {item.dias.map((dia, index) => (
                            <span
                              key={index}
                              className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-medium rounded-lg border border-blue-100"
                            >
                              {dia} dias
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {item.tipo.map((t, index) => (
                            <span
                              key={index}
                              className="px-2.5 py-1 bg-purple-50 text-purple-700 text-xs font-medium rounded-lg border border-purple-100"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${
                            item.ativo
                              ? "bg-green-50 text-green-700 border border-green-100"
                              : "bg-red-50 text-red-700 border border-red-100"
                          }`}
                        >
                          {item.ativo ? (
                            <>
                              <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                              Ativo
                            </>
                          ) : (
                            <>
                              <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                              Inativo
                            </>
                          )}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {item.updated_at
                            ? formatarData(item.updated_at)
                            : item.created_at
                            ? formatarData(item.created_at)
                            : "N/A"}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {item.updated_at ? "Atualizado" : "Criado"}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => abrirModalEditar(item)}
                            className="inline-flex items-center cursor-pointer gap-1.5 px-3 py-1.5 bg-linear-to-r from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 text-blue-700 rounded-full text-sm font-medium transition-all shadow-sm hover:shadow"
                            title="Editar"
                          >
                            <FiEdit2 size={14} />
                            Editar
                          </button>
                          <button
                            onClick={() => excluir(item.id)}
                            className="inline-flex items-center cursor-pointer gap-1.5 px-3 py-1.5 bg-linear-to-r from-red-50 to-red-100 hover:from-red-100 hover:to-red-200 text-red-700 rounded-full text-sm font-medium transition-all shadow-sm hover:shadow"
                            title="Excluir"
                          >
                            <FiTrash2 size={14} />
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          {listaFiltrada.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="text-sm text-gray-600">
                  Mostrando{" "}
                  <span className="font-semibold">{listaFiltrada.length}</span>{" "}
                  de <span className="font-semibold">{lista.length}</span>{" "}
                  condição{lista.length !== 1 ? "es" : ""}
                  {busca && " (filtradas)"}
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span className="text-sm text-gray-600">
                      {lista.filter((p) => p.ativo).length} ativa
                      {lista.filter((p) => p.ativo).length !== 1 ? "s" : ""}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span className="text-sm text-gray-600">
                      {lista.filter((p) => !p.ativo).length} inativa
                      {lista.filter((p) => !p.ativo).length !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal - DESIGN PROFISSIONAL CORRIGIDO */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          {/* Overlay com click para fechar */}
          <div className="fixed inset-0" onClick={fecharModal} />

          {/* Modal Container */}
          <div
            className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden z-10"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 z-20 bg-linear-to-r from-blue-600 to-blue-700 px-6 py-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/20 rounded-lg">
                    {editId ? (
                      <FiEdit2 className="text-white text-xl" />
                    ) : (
                      <IoMdAdd className="text-white text-xl" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">
                      {editId ? "Editar Condição" : "Nova Condição"}
                    </h2>
                    <p className="text-blue-100 text-sm mt-1">
                      {editId
                        ? "Atualize os dados da condição"
                        : "Preencha os dados para criar uma nova condição"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={fecharModal}
                  className="text-white/90 hover:text-white p-2 hover:bg-white/20 rounded-lg transition-all"
                  title="Fechar modal"
                  aria-label="Fechar"
                >
                  <IoMdClose size={24} />
                </button>
              </div>
            </div>

            {/* Conteúdo rolável */}
            <div className="overflow-y-auto max-h-[calc(90vh-80px)]">
              <form onSubmit={salvar} className="p-6">
                <div className="space-y-6">
                  {/* Nome da Condição */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nome da Condição *
                    </label>
                    <input
                      name="condicao"
                      value={form.condicao}
                      onChange={handleChange}
                      placeholder="Ex: Parcelado em 3x sem juros, À vista com desconto"
                      className="w-full border border-gray-300 rounded-xl px-4 py-3.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all hover:border-gray-400"
                      required
                      disabled={salvando}
                    />
                  </div>

                  {/* Valor Mínimo */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Valor Mínimo (R$) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        <FiDollarSign size={20} />
                      </span>
                      <input
                        name="valor_minimo"
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.valor_minimo}
                        onChange={handleChange}
                        placeholder="0,00"
                        className="w-full border border-gray-300 rounded-xl pl-12 pr-4 py-3.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all hover:border-gray-400"
                        required
                        disabled={salvando}
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                        BRL
                      </div>
                    </div>
                  </div>

                  {/* Dias de Vencimento */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-sm font-medium text-gray-700">
                        Dias de Vencimento *
                      </label>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {diasAtuais.length} dia
                        {diasAtuais.length !== 1 ? "s" : ""} selecionado
                        {diasAtuais.length !== 1 ? "s" : ""}
                      </span>
                    </div>

                    {/* Dias selecionados */}
                    {diasAtuais.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {diasAtuais.map((dia) => (
                          <span
                            key={dia}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-700 text-sm rounded-lg border border-blue-100"
                          >
                            <IoMdCalendar size={14} />
                            {dia} dias
                            <button
                              type="button"
                              onClick={() => removerDia(dia)}
                              className="text-blue-500 hover:text-blue-700 ml-2"
                              aria-label={`Remover ${dia} dias`}
                            >
                              <IoMdClose size={14} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <input
                      name="dias"
                      value={form.dias}
                      onChange={handleChange}
                      placeholder="Digite os dias separados por vírgula (ex: 7, 14, 30)"
                      className="w-full border border-gray-300 rounded-xl px-4 py-3.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all hover:border-gray-400 mb-4"
                      required
                      disabled={salvando}
                    />

                    {/* Sugestões de dias */}
                    <div>
                      <p className="text-xs text-gray-600 mb-2 font-medium">
                        Sugestões rápidas:
                      </p>
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                        {diasSugeridos.map((dia) => (
                          <button
                            key={dia}
                            type="button"
                            onClick={() => adicionarDiaSugerido(dia)}
                            disabled={diasAtuais.includes(dia.toString())}
                            className={`flex flex-col items-center justify-center p-3 rounded-lg border transition-all ${
                              diasAtuais.includes(dia.toString())
                                ? "bg-blue-100 text-blue-700 border-blue-200"
                                : "bg-gray-50 hover:bg-gray-100 text-gray-700 border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            <span className="text-lg font-bold">{dia}</span>
                            <span className="text-xs">dias</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Tipos de Pagamento */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <label className="block text-sm font-medium text-gray-700">
                        Tipos de Pagamento *
                      </label>
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                        {tiposAtuais.length} tipo
                        {tiposAtuais.length !== 1 ? "s" : ""} selecionado
                        {tiposAtuais.length !== 1 ? "s" : ""}
                      </span>
                    </div>

                    {/* Tipos selecionados */}
                    {tiposAtuais.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {tiposAtuais.map((tipo) => (
                          <span
                            key={tipo}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-purple-50 text-purple-700 text-sm rounded-lg border border-purple-100"
                          >
                            <FiCreditCard size={14} />
                            {tipo}
                            <button
                              type="button"
                              onClick={() => removerTipo(tipo)}
                              className="text-purple-500 hover:text-purple-700 ml-2"
                              aria-label={`Remover ${tipo}`}
                            >
                              <IoMdClose size={14} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <input
                      name="tipo"
                      value={form.tipo}
                      onChange={handleChange}
                      placeholder="Digite os tipos separados por vírgula (ex: Boleto, PIX, Cartão)"
                      className="w-full border border-gray-300 rounded-xl px-4 py-3.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all hover:border-gray-400 mb-4"
                      required
                      disabled={salvando}
                    />

                    {/* Sugestões de tipos */}
                    <div>
                      <p className="text-xs text-gray-600 mb-2 font-medium">
                        Sugestões rápidas:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {tiposSugeridos.map((tipo) => (
                          <button
                            key={tipo}
                            type="button"
                            onClick={() => adicionarTipoSugerido(tipo)}
                            disabled={tiposAtuais.includes(tipo)}
                            className={`px-3 py-2 text-sm rounded-lg border transition-all text-center ${
                              tiposAtuais.includes(tipo)
                                ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed line-through"
                                : "bg-linear-to-r from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200 text-purple-700 border-purple-200 hover:border-purple-300"
                            }`}
                          >
                            {tipo}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Status Ativo */}
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-gray-900">
                          Status da Condição
                        </h4>
                        <p className="text-sm text-gray-600 mt-1">
                          {form.ativo
                            ? "Esta condição será visível para os clientes"
                            : "Esta condição ficará oculta dos clientes"}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <input
                            type="checkbox"
                            name="ativo"
                            checked={form.ativo}
                            onChange={handleChange}
                            className="sr-only peer"
                            id="ativo-checkbox"
                            disabled={salvando}
                          />
                          <label
                            htmlFor="ativo-checkbox"
                            className="relative w-14 h-7 bg-gray-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-green-600 cursor-pointer"
                          ></label>
                        </div>
                        <span
                          className={`px-3 py-1.5 rounded-lg font-medium ${
                            form.ativo
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {form.ativo ? "Ativo" : "Inativo"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="sticky bottom-0 bg-white pt-6 mt-6 border-t border-gray-200">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={fecharModal}
                      disabled={salvando}
                      className="flex-1 px-6 py-3.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-medium disabled:opacity-50 hover:shadow-sm flex items-center justify-center gap-2"
                    >
                      <IoMdArrowBack size={18} />
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={salvando}
                      className="flex-1 px-6 py-3.5 bg-linear-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-xl transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-md hover:shadow-lg"
                    >
                      {salvando ? (
                        <>
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                          Processando...
                        </>
                      ) : editId ? (
                        <>
                          <FiCheck size={18} />
                          Atualizar Condição
                        </>
                      ) : (
                        <>
                          <IoMdAdd size={18} />
                          Criar Condição
                        </>
                      )}
                    </button>
                  </div>

                  {/* Nota de ajuda */}
                  <p className="text-xs text-gray-500 text-center mt-4">
                    * Campos obrigatórios. Use vírgulas para separar múltiplos
                    valores.
                  </p>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
