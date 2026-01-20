"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function LoginPage() {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ user, password }),
      });

      if (res.ok) {
        setTimeout(() => {
          router.replace("/produtos");
        }, 150);
      } else {
        const data = await res.json();
        setError(data.message || "Usuário ou senha inválidos");
      }
    } catch (err) {
      setError("Erro ao conectar com o servidor");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="grid min-h-screen grid-cols-1 lg:grid-cols-1 bg-linear-to-br from-white via-gray-50 to-gray-100">
      {/* LOGIN */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-3xl bg-white p-10 shadow-2xl">
          {/* LOGO */}
          <div className="mb-10 text-center">
            <div className="mb-6 flex justify-center">
              <div className="rounded-full bg-linear-to-br from-blue-600 to-orange-600 p-0.75 shadow-xl">
                <Image
                  src="/mk-logo.jpeg"
                  alt="MK Logo"
                  width={120}
                  height={120}
                  className="rounded-full bg-white p-2"
                  priority
                />
              </div>
            </div>

            <p className="text-gray-600 text-lg">
              Faça login para acessar o Gerenciador da extensão
            </p>
          </div>

          {/* ERRO */}
          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 animate-pulse">
              {error}
            </div>
          )}

          {/* FORM */}
          <form onSubmit={handleLogin} className="space-y-5">
            <input
              type="text"
              placeholder="Usuário"
              value={user}
              onChange={(e) => {
                setUser(e.target.value);
                if (error) setError("");
              }}
              required
              className="w-full rounded-full border border-gray-300 bg-gray-50 px-4 py-3 text-gray-800 shadow-inner outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/20"
            />

            <input
              type="password"
              placeholder="Senha"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              required
              className="w-full rounded-full border border-gray-300 bg-gray-50 px-4 py-3 text-gray-800 shadow-inner outline-none transition focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-500/20"
            />

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-gray-600">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                Lembrar-me
              </label>

              <button
                type="button"
                className="font-medium text-blue-600 hover:text-orange-500 transition-colors"
              >
                Esqueceu a senha?
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-full cursor-pointer bg-linear-to-r from-blue-600 via-blue-700 to-orange-500 py-3 text-lg font-bold text-white shadow-xl transition-all hover:scale-[1.03] hover:shadow-2xl disabled:opacity-60"
            >
              {isLoading ? "Carregando..." : "Entrar"}
            </button>
          </form>

          <p className="mt-8 text-center text-gray-600">
            Precisa de ajuda?{" "}
            <button
              type="button"
              className="font-semibold text-blue-600 cursor-pointer hover:text-orange-500 transition-colors"
              onClick={() => router.push("/")}
            >
              Contate o suporte
            </button>
          </p>
        </div>
      </div>
    </section>
  );
}
