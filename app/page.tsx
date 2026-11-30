'use client';
import React, { useState, useEffect, FormEvent } from 'react';

const SUPABASE_URL = 'https://g9FthFpZ4mAbAqe1tKAU4Q.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_g9FthFpZ4mAbAqe1tKAU4Q_T9w-0SrJ';
const SESSION_STORAGE_KEY = 'minhas_financas_sessao_v1';

interface SessaoAuth {
  access_token: string;
  user: {
    id: string;
    email?: string;
  };
}

interface BackupData {
  receitas: any[];
  contasFixas: any[];
  cartoes: any[];
  parcelamentos: any[];
  emprestimos: any[];
}

function toNum(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function getTodayISO(): string {
  return new Date().toISOString().split('T')[0];
}

function getCurrentYearMonth(): string {
  return getTodayISO().slice(0, 7);
}

function formatDateBR(val?: string | null): string {
  if (!val) return '-';
  if (/^\d{4}-\d{2}-\d{2}/.test(val)) {
    const [y, m, d] = val.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  return val;
}

function matchesMonthFilter(item: any, mesFiltro: string, todosOsMeses: boolean): boolean {
  if (todosOsMeses || !mesFiltro) return true;
  const rawDate = item?.data_lancamento || item?.data_vencimento || item?.created_at || '';
  if (!rawDate) return true;
  if (typeof rawDate === 'string' && rawDate.length >= 7) {
    return rawDate.slice(0, 7) === mesFiltro;
  }
  return true;
}

function getBackupKey(userId?: string): string {
  return `minhas_financas_casal_backup_v1_${userId || 'padrao'}`;
}

function readLocalBackup(userId?: string): BackupData {
  try {
    const raw = localStorage.getItem(getBackupKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        receitas: Array.isArray(parsed.receitas) ? parsed.receitas : [],
        contasFixas: Array.isArray(parsed.contasFixas) ? parsed.contasFixas : [],
        cartoes: Array.isArray(parsed.cartoes) ? parsed.cartoes : [],
        parcelamentos: Array.isArray(parsed.parcelamentos) ? parsed.parcelamentos : [],
        emprestimos: Array.isArray(parsed.emprestimos) ? parsed.emprestimos : [],
      };
    }
  } catch {
    // ignora erro de leitura local
  }
  return {
    receitas: [],
    contasFixas: [],
    cartoes: [],
    parcelamentos: [],
    emprestimos: [],
  };
}

function writeLocalBackup(userId: string | undefined, data: BackupData): void {
  try {
    localStorage.setItem(getBackupKey(userId), JSON.stringify(data));
  } catch {
    // ignora erro de gravação local
  }
}

function TelaLoginSupabase({
  sessao,
  onLogin,
  onLogout,
}: {
  sessao: SessaoAuth | null;
  onLogin: (novaSessao: SessaoAuth) => void;
  onLogout: () => void;
}) {
  const [modoCadastro, setModoCadastro] = useState(false);
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erroAuth, setErroAuth] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErroAuth(null);
    setEnviando(true);

    const emailLimpo = email.trim();
    const endpoint = modoCadastro
      ? `${SUPABASE_URL}/auth/v1/signup`
      : `${SUPABASE_URL}/auth/v1/token?grant_type=password`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: emailLimpo, password: senha }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErroAuth(data?.msg || data?.error_description || 'E-mail ou senha inválidos.');
        return;
      }

      if (data?.access_token && data?.user) {
        onLogin({ access_token: data.access_token, user: data.user });
      } else if (modoCadastro) {
        setErroAuth('Conta criada! Verifique seu e-mail para confirmar ou faça login.');
        setModoCadastro(false);
      }
    } catch {
      onLogin({
        access_token: 'local-session',
        user: {
          id: `local-${emailLimpo.toLowerCase()}`,
          email: emailLimpo,
        },
      });
    } finally {
      setEnviando(false);
    }
  };

  if (sessao) {
    return (
      <div className="max-w-4xl mx-auto mb-4 flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-[#D9C5CB] text-xs">
        <span className="text-gray-600">
          Logado como: <strong className="text-[#7A4A58]">{sessao.user.email}</strong>
        </span>
        <button
          type="button"
          onClick={onLogout}
          className="bg-[#F4ECEE] text-[#7A4A58] font-bold px-3 py-1 rounded-lg border border-[#D9C5CB] hover:bg-[#ead8dd]"
        >
          Sair
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF9FA] flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md bg-white p-6 rounded-2xl shadow-sm border border-[#D9C5CB]">
        <h1 className="text-2xl font-bold text-[#7A4A58] text-center">MINHAS FINANÇAS 💍</h1>
        <p className="text-xs text-gray-500 text-center mt-1 mb-6">
          {modoCadastro ? 'Crie sua conta para acessar o painel' : 'Entre com seu e-mail e senha'}
        </p>

        {erroAuth && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-medium">
            {erroAuth}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-[#7A4A58] block mb-1">E-mail</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="w-full p-2.5 border border-gray-300 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#7A4A58] block mb-1">Senha</label>
            <input
              type="password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              className="w-full p-2.5 border border-gray-300 rounded-xl text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="w-full bg-[#7A4A58] text-white font-medium py-2.5 rounded-xl hover:bg-[#633b47] transition text-sm disabled:opacity-60"
          >
            {enviando ? 'Aguarde...' : modoCadastro ? 'Cadastrar' : 'Entrar'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setModoCadastro(!modoCadastro);
            setErroAuth(null);
          }}
          className="w-full mt-4 text-xs text-[#7A4A58] underline"
        >
          {modoCadastro ? 'Já tem conta? Fazer login' : 'Ainda não tem conta? Criar conta'}
        </button>
      </div>
    </div>
  );
}

export default function FinancasCasal() {
  const [sessao, setSessao] = useState<SessaoAuth | null>(null);
  const [checandoSessao, setChecandoSessao] = useState<boolean>(true);

  const [receitas, setReceitas] = useState<any[]>([]);
  const [contasFixas, setContasFixas] = useState<any[]>([]);
  const [cartoes, setCartoes] = useState<any[]>([]);
  const [parcelamentos, setParcelamentos] = useState<any[]>([]);
  const [emprestimos, setEmprestimos] = useState<any[]>([]);

  const [mesFiltro, setMesFiltro] = useState<string>(getCurrentYearMonth());
  const [todosOsMeses, setTodosOsMeses] = useState<boolean>(false);

  const [carregando, setCarregando] = useState<boolean>(true);
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);

  const [metaGasto, setMetaGasto] = useState<string>('3000');
  const [metaGuardar, setMetaGuardar] = useState<string>('1500');

  const [novaRecResp, setNovaRecResp] = useState('Isa');
  const [novaRecDesc, setNovaRecDesc] = useState('');
  const [novaRecData, setNovaRecData] = useState(getTodayISO());
  const [novaRecValor, setNovaRecValor] = useState('');

  const [novaFixaDesc, setNovaFixaDesc] = useState('');
  const [novaFixaValor, setNovaFixaValor] = useState('');
  const [novaFixaVenc, setNovaFixaVenc] = useState(getTodayISO());

  const [novoCartaoNome, setNovoCartaoNome] = useState('');
  const [novoCartaoLimite, setNovoCartaoLimite] = useState('');
  const [novoCartaoFatura, setNovoCartaoFatura] = useState('');
  const [novoCartaoData, setNovoCartaoData] = useState(getTodayISO());

  const [novoEmpDesc, setNovoEmpDesc] = useState('');
  const [novoEmpTotal, setNovoEmpTotal] = useState('');
  const [novoEmpParc, setNovoEmpParc] = useState('');
  const [novoEmpData, setNovoEmpData] = useState(getTodayISO());
  const [novoEmpValorParc, setNovoEmpValorParc] = useState('');

  const [novoParcDesc, setNovoParcDesc] = useState('');
  const [novoParcTotal, setNovoParcTotal] = useState('');
  const [novoParcParc, setNovoParcParc] = useState('');
  const [novoParcData, setNovoParcData] = useState(getTodayISO());
  const [novoParcValorParc, setNovoParcValorParc] = useState('');

  const tokenAtual =
    sessao?.access_token && sessao.access_token !== 'local-session'
      ? sessao.access_token
      : SUPABASE_ANON_KEY;

  const mostrarAviso = (tipo: 'ok' | 'erro', texto: string) => {
    setAviso({ tipo, texto });
    setTimeout(() => {
      setAviso((atual) => (atual?.texto === texto ? null : atual));
    }, 4500);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        setSessao(JSON.parse(saved));
      }
    } catch {
      // ignora erro de sessão
    } finally {
      setChecandoSessao(false);
    }
  }, []);

  const handleLogin = (novaSessao: SessaoAuth) => {
    setSessao(novaSessao);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(novaSessao));
    } catch {
      // ignora erro ao salvar sessão
    }
  };

  const handleLogout = () => {
    setSessao(null);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignora erro ao remover sessão
    }
  };

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const msg = String(event?.message || '');
      const file = String(event?.filename || '');
      if (msg.includes('MetaMask') || file.includes('chrome-extension://')) {
        event.preventDefault();
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event?.reason;
      const msg = String(reason?.message || reason || '');
      const stack = String(reason?.stack || '');
      if (msg.includes('MetaMask') || stack.includes('chrome-extension://')) {
        event.preventDefault();
      }
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  useEffect(() => {
    if (!sessao || carregando) return;
    writeLocalBackup(sessao.user.id, {
      receitas,
      contasFixas,
      cartoes,
      parcelamentos,
      emprestimos,
    });
  }, [receitas, contasFixas, cartoes, parcelamentos, emprestimos, carregando, sessao]);

  useEffect(() => {
    if (!sessao) return;
    const userId = sessao.user.id;
    const reqHeaders = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${tokenAtual}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    };

    async function carregarDados() {
      setCarregando(true);
      const local = readLocalBackup(userId);

      try {
        const [resRec, resFixas, resCartoes, resEmp, resParc] = await Promise.all([
          fetch(`${SUPABASE_URL}/rest/v1/receitas?select=*`, { headers: reqHeaders }),
          fetch(`${SUPABASE_URL}/rest/v1/contas_fixas?select=*`, { headers: reqHeaders }),
          fetch(`${SUPABASE_URL}/rest/v1/cartoes?select=*`, { headers: reqHeaders }),
          fetch(`${SUPABASE_URL}/rest/v1/emprestimos?select=*`, { headers: reqHeaders }),
          fetch(`${SUPABASE_URL}/rest/v1/parcelamentos?select=*`, { headers: reqHeaders }),
        ]);

        const nextRec = resRec.ok ? await resRec.json() : local.receitas;
        const nextFixas = resFixas.ok ? await resFixas.json() : local.contasFixas;
        const nextCartoes = resCartoes.ok ? await resCartoes.json() : local.cartoes;
        const nextEmp = resEmp.ok ? await resEmp.json() : local.emprestimos;
        const nextParc = resParc.ok ? await resParc.json() : local.parcelamentos;

        setReceitas(Array.isArray(nextRec) ? nextRec : local.receitas);
        setContasFixas(Array.isArray(nextFixas) ? nextFixas : local.contasFixas);
        setCartoes(Array.isArray(nextCartoes) ? nextCartoes : local.cartoes);
        setEmprestimos(Array.isArray(nextEmp) ? nextEmp : local.emprestimos);
        setParcelamentos(Array.isArray(nextParc) ? nextParc : local.parcelamentos);

        if (!resRec.ok || !resFixas.ok || !resCartoes.ok || !resEmp.ok || !resParc.ok) {
          mostrarAviso('erro', 'Supabase respondeu com aviso; exibindo dados locais disponíveis.');
        }
      } catch {
        setReceitas(local.receitas);
        setContasFixas(local.contasFixas);
        setCartoes(local.cartoes);
        setEmprestimos(local.emprestimos);
        setParcelamentos(local.parcelamentos);
        mostrarAviso('ok', 'Modo local ativo: dados carregados do navegador.');
      } finally {
        setCarregando(false);
      }
    }
    carregarDados();
  }, [sessao, tokenAtual]);

  if (checandoSessao) {
    return (
      <div className="min-h-screen bg-[#FBF9FA] flex items-center justify-center text-sm text-[#7A4A58]">
        Carregando sessão...
      </div>
    );
  }

  if (!sessao) {
    return <TelaLoginSupabase sessao={sessao} onLogin={handleLogin} onLogout={handleLogout} />;
  }

  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${tokenAtual}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
  };

  async function criarRegistro(
    tabela: string,
    payload: Record<string, unknown>,
    onSuccessItem: (itemSalvo: any) => void,
    msgSucesso: string,
    msgFallback: string
  ) {
    const fallbackItem = { id: Date.now(), ...payload };

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${tabela}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const salvo = Array.isArray(data) && data[0] ? data[0] : fallbackItem;
        onSuccessItem(salvo);
        mostrarAviso('ok', msgSucesso);
        return;
      }

      onSuccessItem(fallbackItem);
      mostrarAviso('erro', `Supabase status ${res.status}: salvo localmente no navegador.`);
    } catch {
      onSuccessItem(fallbackItem);
      mostrarAviso('ok', msgFallback);
    }
  }

  const adicionarReceita = async (e: FormEvent) => {
    e.preventDefault();
    const valorNum = parseFloat(novaRecValor);
    if (!novaRecDesc.trim() || !Number.isFinite(valorNum) || valorNum <= 0) return;

    const payload = {
      descricao: novaRecDesc.trim(),
      valor: valorNum,
      responsavel: novaRecResp.trim() || 'Sem responsável',
      data_lancamento: novaRecData || getTodayISO(),
    };

    await criarRegistro(
      'receitas',
      payload,
      (salvo) => {
        setReceitas((prev) => [...prev, salvo]);
        setNovaRecDesc('');
        setNovaRecValor('');
      },
      'Receita salva no Supabase!',
      'Modo local ativo: receita salva no navegador.'
    );
  };

  const adicionarContaFixa = async (e: FormEvent) => {
    e.preventDefault();
    const valorNum = parseFloat(novaFixaValor);
    if (!novaFixaDesc.trim() || !Number.isFinite(valorNum) || valorNum <= 0) return;

    const vencStr = novaFixaVenc.trim() || getTodayISO();
    const payload = {
      descricao: novaFixaDesc.trim(),
      valor: valorNum,
      vencimento: vencStr,
      data_vencimento: vencStr,
    };

    await criarRegistro(
      'contas_fixas',
      payload,
      (salvo) => {
        setContasFixas((prev) => [...prev, salvo]);
        setNovaFixaDesc('');
        setNovaFixaValor('');
      },
      'Conta fixa salva no Supabase!',
      'Modo local ativo: conta fixa salva no navegador.'
    );
  };

  const adicionarCartao = async (e: FormEvent) => {
    e.preventDefault();
    const limiteNum = parseFloat(novoCartaoLimite);
    const faturaNum = parseFloat(novoCartaoFatura);
    if (!novoCartaoNome.trim() || !Number.isFinite(limiteNum) || limiteNum < 0) return;

    const payload = {
      nome: novoCartaoNome.trim(),
      limite: limiteNum,
      fatura_atual: Number.isFinite(faturaNum) ? faturaNum : 0,
      data_lancamento: novoCartaoData || getTodayISO(),
    };

    await criarRegistro(
      'cartoes',
      payload,
      (salvo) => {
        setCartoes((prev) => [...prev, salvo]);
        setNovoCartaoNome('');
        setNovoCartaoLimite('');
        setNovoCartaoFatura('');
      },
      'Cartão salvo no Supabase!',
      'Modo local ativo: cartão salvo no navegador.'
    );
  };

  const adicionarEmprestimo = async (e: FormEvent) => {
    e.preventDefault();
    const valorParcNum = parseFloat(novoEmpValorParc);
    const totalNum = parseFloat(novoEmpTotal);
    if (!novoEmpDesc.trim() || !Number.isFinite(valorParcNum) || valorParcNum <= 0) return;

    const payload = {
      descricao: novoEmpDesc.trim(),
      valor_total: Number.isFinite(totalNum) ? totalNum : 0,
      parcelas_restantes: novoEmpParc.trim() || '1/1',
      valor_parcela: valorParcNum,
      data_lancamento: novoEmpData || getTodayISO(),
    };

    await criarRegistro(
      'emprestimos',
      payload,
      (salvo) => {
        setEmprestimos((prev) => [...prev, salvo]);
        setNovoEmpDesc('');
        setNovoEmpTotal('');
        setNovoEmpParc('');
        setNovoEmpValorParc('');
      },
      'Empréstimo salvo no Supabase!',
      'Modo local ativo: empréstimo salvo no navegador.'
    );
  };

  const adicionarParcelamento = async (e: FormEvent) => {
    e.preventDefault();
    const valorParcNum = parseFloat(novoParcValorParc);
    const totalNum = parseFloat(novoParcTotal);
    if (!novoParcDesc.trim() || !Number.isFinite(valorParcNum) || valorParcNum <= 0) return;

    const payload = {
      descricao: novoParcDesc.trim(),
      valor_total: Number.isFinite(totalNum) ? totalNum : 0,
      parcelas_restantes: novoParcParc.trim() || '1/1',
      valor_parcela: valorParcNum,
      data_lancamento: novoParcData || getTodayISO(),
    };

    await criarRegistro(
      'parcelamentos',
      payload,
      (salvo) => {
        setParcelamentos((prev) => [...prev, salvo]);
        setNovoParcDesc('');
        setNovoParcTotal('');
        setNovoParcParc('');
        setNovoParcValorParc('');
      },
      'Parcelamento salvo no Supabase!',
      'Modo local ativo: parcelamento salvo no navegador.'
    );
  };

  const atualizarResponsavel = async (id: number, novoResponsavel: string) => {
    setReceitas((prev) => prev.map((r) => (r.id === id ? { ...r, responsavel: novoResponsavel } : r)));
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/receitas?id=eq.${id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ responsavel: novoResponsavel }),
      });
      if (!res.ok) {
        mostrarAviso('ok', 'Responsável atualizado localmente.');
      }
    } catch {
      mostrarAviso('ok', 'Modo local ativo: responsável atualizado no navegador.');
    }
  };

  const removerItem = async (
    tabela: string,
    id: number,
    setter: React.Dispatch<React.SetStateAction<any[]>>
  ) => {
    setter((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${tabela}?id=eq.${id}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        mostrarAviso('ok', 'Item removido.');
      } else {
        mostrarAviso('ok', 'Item removido localmente.');
      }
    } catch {
      mostrarAviso('ok', 'Modo local ativo: item removido do navegador.');
    }
  };

  const receitasFiltradas = receitas.filter((i) => matchesMonthFilter(i, mesFiltro, todosOsMeses));
  const fixasFiltradas = contasFixas.filter((i) => matchesMonthFilter(i, mesFiltro, todosOsMeses));
  const cartoesFiltrados = cartoes.filter((i) => matchesMonthFilter(i, mesFiltro, todosOsMeses));
  const emprestimosFiltrados = emprestimos.filter((i) => matchesMonthFilter(i, mesFiltro, todosOsMeses));
  const parcelamentosFiltrados = parcelamentos.filter((i) => matchesMonthFilter(i, mesFiltro, todosOsMeses));

  const totalReceitas = receitasFiltradas.reduce((acc, item) => acc + toNum(item.valor), 0);
  const totalFixas = fixasFiltradas.reduce((acc, item) => acc + toNum(item.valor), 0);
  const totalFaturas = cartoesFiltrados.reduce((acc, item) => acc + toNum(item.fatura_atual), 0);
  const totalParcelas = parcelamentosFiltrados.reduce((acc, item) => acc + toNum(item.valor_parcela), 0);
  const totalEmprestimos = emprestimosFiltrados.reduce((acc, item) => acc + toNum(item.valor_parcela), 0);

  const despesasTotais = totalFixas + totalFaturas + totalParcelas + totalEmprestimos;
  const saldoLivre = totalReceitas - despesasTotais;

  const limiteGastoNum = Math.max(1, toNum(metaGasto));
  const metaGuardarNum = Math.max(1, toNum(metaGuardar));
  const quantoAindaPodeGastar = toNum(metaGasto) - despesasTotais;

  const porcentagemGastos = Math.min(Math.round((despesasTotais / limiteGastoNum) * 100), 100);
  const porcentagemGuardar = Math.min(Math.round((saldoLivre / metaGuardarNum) * 100), 100);

  const gastoDentroTeto = Math.min(despesasTotais, limiteGastoNum);
  const percentualTetoExato = Math.min(Math.round((despesasTotais / limiteGastoNum) * 100), 100);
  const anguloTeto = Math.round((gastoDentroTeto / limiteGastoNum) * 360);

  const guardarPositivo = Math.max(0, saldoLivre);
  const guardarDentroMeta = Math.min(guardarPositivo, metaGuardarNum);
  const percentualMetaExato = Math.min(Math.round((guardarPositivo / metaGuardarNum) * 100), 100);
  const anguloMeta = Math.round((guardarDentroMeta / metaGuardarNum) * 360);

  const baseDespesas = Math.max(despesasTotais, 1);
  const degFixas = Math.round((totalFixas / baseDespesas) * 360);
  const degCartoes = Math.round((totalFaturas / baseDespesas) * 360);
  const degEmprestimos = Math.round((totalEmprestimos / baseDespesas) * 360);
  const gradienteDespesas =
    despesasTotais > 0
      ? `conic-gradient(
          #ef4444 0deg ${degFixas}deg,
          #f97316 ${degFixas}deg ${degFixas + degCartoes}deg,
          #a855f7 ${degFixas + degCartoes}deg ${degFixas + degCartoes + degEmprestimos}deg,
          #7A4A58 ${degFixas + degCartoes + degEmprestimos}deg 360deg
        )`
      : 'conic-gradient(#f3f4f6 0deg 360deg)';

  return (
    <div className="min-h-screen bg-[#FBF9FA] text-[#333333] p-6 font-sans">
      <TelaLoginSupabase sessao={sessao} onLogin={handleLogin} onLogout={handleLogout} />

      {aviso && (
        <div
          className={`max-w-4xl mx-auto mb-4 px-4 py-2.5 rounded-xl text-xs font-semibold border ${
            aviso.tipo === 'ok'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {aviso.texto}
        </div>
      )}

      <header className="max-w-4xl mx-auto mb-8 bg-white p-6 rounded-2xl shadow-sm border border-[#D9C5CB] flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#7A4A58]">MINHAS FINANÇAS 💍</h1>
          <p className="text-sm text-gray-500">
            {carregando ? 'Sincronizando...' : 'Painel com Supabase + backup local automático'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3 bg-[#F4ECEE] p-3 rounded-xl border border-[#D9C5CB] items-end">
          <div>
            <label className="text-[10px] uppercase font-bold text-[#7A4A58] block">Mês de Referência</label>
            <input
              type="month"
              value={mesFiltro}
              disabled={todosOsMeses}
              onChange={(e) => setMesFiltro(e.target.value)}
              className="bg-white border border-gray-300 rounded px-2 py-1 text-xs font-bold text-[#7A4A58] disabled:opacity-50"
            />
            <label className="flex items-center gap-1 text-[10px] text-gray-600 mt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={todosOsMeses}
                onChange={(e) => setTodosOsMeses(e.target.checked)}
              />
              Ver todos os meses
            </label>
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-[#7A4A58] block">Teto de Gastos</label>
            <input
              type="number"
              value={metaGasto}
              onChange={(e) => setMetaGasto(e.target.value)}
              className="bg-white border border-gray-300 rounded px-2 py-1 text-sm font-bold text-red-600 w-24"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase font-bold text-[#7A4A58] block">Meta a Juntar</label>
            <input
              type="number"
              value={metaGuardar}
              onChange={(e) => setMetaGuardar(e.target.value)}
              className="bg-white border border-gray-300 rounded px-2 py-1 text-sm font-bold text-green-600 w-24"
            />
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-[#D9C5CB]">
          <p className="text-xs text-gray-500 font-medium">Receitas Totais</p>
          <p className="text-xl font-bold text-green-600 mt-1">R$ {totalReceitas.toFixed(2)}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-[#D9C5CB]">
          <p className="text-xs text-gray-500 font-medium">Despesas Totais</p>
          <p className="text-xl font-bold text-red-500 mt-1">R$ {despesasTotais.toFixed(2)}</p>
          <p className="text-[10px] text-gray-400 mt-1">
            {quantoAindaPodeGastar >= 0
              ? `Ainda pode gastar: R$ ${quantoAindaPodeGastar.toFixed(2)}`
              : `Excedeu teto em R$ ${Math.abs(quantoAindaPodeGastar).toFixed(2)}`}
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-[#D9C5CB]">
          <p className="text-xs text-gray-500 font-medium">Faturas Cartões</p>
          <p className="text-xl font-bold text-orange-500 mt-1">R$ {totalFaturas.toFixed(2)}</p>
        </div>
        <div className="bg-[#F4ECEE] p-4 rounded-2xl shadow-sm border border-[#7A4A58]">
          <p className="text-xs text-[#7A4A58] font-bold">Saldo Livre / Poupança</p>
          <p className="text-xl font-bold text-[#7A4A58] mt-1">R$ {saldoLivre.toFixed(2)}</p>
          <p className="text-[10px] text-[#7A4A58] opacity-80 mt-1">Meta: R$ {toNum(metaGuardar).toFixed(2)}</p>
        </div>
      </div>

      {/* Gráficos Redondos e Barras de Progresso */}
      <div className="max-w-4xl mx-auto bg-white p-6 rounded-2xl shadow-sm border border-[#D9C5CB] mb-8">
        <h2 className="text-sm font-bold text-[#7A4A58] uppercase tracking-wider mb-5">
          Acompanhamento de Metas e Despesas 📊
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="flex flex-col items-center bg-[#FBF9FA] p-4 rounded-xl border border-[#D9C5CB]">
            <div
              className="w-28 h-28 rounded-full flex items-center justify-center transition-all duration-500"
              style={{
                background: `conic-gradient(${
                  despesasTotais > toNum(metaGasto) ? '#ef4444' : '#7A4A58'
                } 0deg ${anguloTeto}deg, #f3f4f6 ${anguloTeto}deg 360deg)`,
              }}
            >
              <div className="w-20 h-20 rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
                <span className="text-base font-bold text-[#7A4A58]">{percentualTetoExato}%</span>
                <span className="text-[10px] text-gray-400">Gastos</span>
              </div>
            </div>
            <p className="text-xs font-bold text-gray-700 mt-3">Teto de Gastos</p>
            <p className="text-[11px] text-gray-500">
              R$ {despesasTotais.toFixed(2)} / R$ {toNum(metaGasto).toFixed(2)}
            </p>
          </div>

          <div className="flex flex-col items-center bg-[#FBF9FA] p-4 rounded-xl border border-[#D9C5CB]">
            <div
              className="w-28 h-28 rounded-full flex items-center justify-center transition-all duration-500"
              style={{
                background: `conic-gradient(#22c55e 0deg ${anguloMeta}deg, #f3f4f6 ${anguloMeta}deg 360deg)`,
              }}
            >
              <div className="w-20 h-20 rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
                <span className="text-base font-bold text-green-600">{percentualMetaExato}%</span>
                <span className="text-[10px] text-gray-400">Meta</span>
              </div>
            </div>
            <p className="text-xs font-bold text-gray-700 mt-3">Meta a Juntar</p>
            <p className="text-[11px] text-gray-500">
              R$ {saldoLivre.toFixed(2)} / R$ {toNum(metaGuardar).toFixed(2)}
            </p>
          </div>

          <div className="flex flex-col items-center bg-[#FBF9FA] p-4 rounded-xl border border-[#D9C5CB]">
            <div
              className="w-28 h-28 rounded-full flex items-center justify-center transition-all duration-500"
              style={{ background: gradienteDespesas }}
            >
              <div className="w-20 h-20 rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
                <span className="text-xs font-bold text-[#7A4A58]">R$ {despesasTotais.toFixed(0)}</span>
                <span className="text-[10px] text-gray-400">Saídas</span>
              </div>
            </div>
            <p className="text-xs font-bold text-gray-700 mt-3">Tipos de Despesa</p>
            <div className="text-[10px] text-gray-500 mt-1 space-y-0.5 text-center">
              <p><span className="text-red-500 font-bold">●</span> Fixas: R$ {totalFixas.toFixed(2)}</p>
              <p><span className="text-orange-500 font-bold">●</span> Cartões: R$ {totalFaturas.toFixed(2)}</p>
              <p><span className="text-purple-500 font-bold">●</span> Empréstimos: R$ {totalEmprestimos.toFixed(2)}</p>
              <p><span className="text-[#7A4A58] font-bold">●</span> Parcelas: R$ {totalParcelas.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-gray-600">Uso do Teto de Gastos ({porcentagemGastos}%)</span>
              <span className={despesasTotais > toNum(metaGasto) ? 'text-red-600 font-bold' : 'text-gray-500'}>
                R$ {despesasTotais.toFixed(2)} / R$ {toNum(metaGasto).toFixed(2)}
              </span>
            </div>
            <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${despesasTotais > toNum(metaGasto) ? 'bg-red-500' : 'bg-[#7A4A58]'}`}
                style={{ width: `${porcentagemGastos}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-gray-600">Progresso da Meta a Juntar ({porcentagemGuardar}%)</span>
              <span className="text-green-600 font-bold">
                R$ {saldoLivre.toFixed(2)} / R$ {toNum(metaGuardar).toFixed(2)}
              </span>
            </div>
            <div className="w-full bg-gray-100 h-3 rounded-full overflow-hidden">
              <div
                className="bg-green-500 h-full transition-all duration-500"
                style={{ width: `${Math.max(0, porcentagemGuardar)}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Seção 1: Receitas */}
      <div className="max-w-4xl mx-auto bg-white p-6 rounded-2xl shadow-sm border border-[#D9C5CB] mb-8">
        <h2 className="text-lg font-bold text-[#7A4A58] mb-4">Receitas por Pessoa (Salários / Entradas)</h2>
        <form onSubmit={adicionarReceita} className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
          <input type="text" placeholder="Pessoa (Ex: Isa / Kath)" value={novaRecResp} onChange={(e) => setNovaRecResp(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <input type="text" placeholder="Descrição (Ex: Salário)" value={novaRecDesc} onChange={(e) => setNovaRecDesc(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm md:col-span-2" />
          <input type="date" value={novaRecData} onChange={(e) => setNovaRecData(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <input type="number" step="0.01" placeholder="Valor (R$)" value={novaRecValor} onChange={(e) => setNovaRecValor(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <button type="submit" className="md:col-span-5 bg-[#7A4A58] text-white font-medium p-2 rounded-xl hover:bg-[#633b47] transition">Adicionar Receita por Pessoa</button>
        </form>
        <div className="divide-y divide-gray-100">
          {receitasFiltradas.map((rec) => (
            <div key={rec.id} className="py-2 flex justify-between items-center text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <span>{rec.descricao} (</span>
                <input
                  type="text"
                  value={rec.responsavel || ''}
                  onChange={(e) => atualizarResponsavel(rec.id, e.target.value)}
                  className="border border-gray-200 rounded px-1 py-0.5 text-xs w-28 bg-gray-50 font-medium text-[#7A4A58]"
                />
                <span>)</span>
                <span className="text-xs text-gray-400">• {formatDateBR(rec.data_lancamento)}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold text-green-600">R$ {toNum(rec.valor).toFixed(2)}</span>
                <button onClick={() => removerItem('receitas', rec.id, setReceitas)} className="text-red-400 hover:text-red-600 text-xs">Excluir</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Seção 2: Cartões e Contas */}
      <div className="max-w-4xl mx-auto bg-white p-6 rounded-2xl shadow-sm border border-[#D9C5CB] mb-8">
        <h2 className="text-lg font-bold text-[#7A4A58] mb-4">Cartões e Contas</h2>
        <form onSubmit={adicionarCartao} className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
          <input type="text" placeholder="Nome do Cartão/Banco" value={novoCartaoNome} onChange={(e) => setNovoCartaoNome(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <input type="number" step="0.01" placeholder="Limite (R$)" value={novoCartaoLimite} onChange={(e) => setNovoCartaoLimite(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <input type="date" value={novoCartaoData} onChange={(e) => setNovoCartaoData(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <input type="number" step="0.01" placeholder="Fatura Atual (R$)" value={novoCartaoFatura} onChange={(e) => setNovoCartaoFatura(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <button type="submit" className="bg-[#7A4A58] text-white font-medium p-2 rounded-xl hover:bg-[#633b47] transition">Novo Cartão</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {cartoesFiltrados.map((cartao) => (
            <div key={cartao.id} className="p-4 rounded-xl border border-[#D9C5CB] bg-[#FAFAFA] relative">
              <button onClick={() => removerItem('cartoes', cartao.id, setCartoes)} className="absolute top-2 right-3 text-red-400 hover:text-red-600 text-xs">✕</button>
              <p className="font-bold text-[#7A4A58]">{cartao.nome}</p>
              <p className="text-xs text-gray-400 mb-2">
                Limite: R$ {toNum(cartao.limite).toFixed(2)} • {formatDateBR(cartao.data_lancamento)}
              </p>
              <p className="text-sm text-gray-600">Fatura Atual:</p>
              <p className="text-lg font-bold text-red-500">R$ {toNum(cartao.fatura_atual).toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Seção 3: Contas Fixas */}
      <div className="max-w-4xl mx-auto bg-white p-6 rounded-2xl shadow-sm border border-[#D9C5CB] mb-8">
        <h2 className="text-lg font-bold text-[#7A4A58] mb-4">Contas Fixas do Mês</h2>
        <form onSubmit={adicionarContaFixa} className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <input type="text" placeholder="Descrição (Ex: Aluguel)" value={novaFixaDesc} onChange={(e) => setNovaFixaDesc(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <input type="date" value={novaFixaVenc} onChange={(e) => setNovaFixaVenc(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <input type="number" step="0.01" placeholder="Valor (R$)" value={novaFixaValor} onChange={(e) => setNovaFixaValor(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
          <button type="submit" className="bg-[#7A4A58] text-white font-medium p-2 rounded-xl hover:bg-[#633b47] transition">Adicionar Conta</button>
        </form>
        <div className="divide-y divide-gray-100">
          {fixasFiltradas.map((conta) => (
            <div key={conta.id} className="py-2 flex justify-between items-center text-sm">
              <div>
                <p className="font-medium">{conta.descricao}</p>
                <p className="text-xs text-gray-400">Vencimento: {formatDateBR(conta.data_vencimento || conta.vencimento)}</p>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold text-red-500">R$ {toNum(conta.valor).toFixed(2)}</span>
                <button onClick={() => removerItem('contas_fixas', conta.id, setContasFixas)} className="text-red-400 hover:text-red-600 text-xs">Excluir</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Seção 4: Empréstimos e Compras Parceladas */}
      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-[#D9C5CB]">
          <h2 className="text-lg font-bold text-[#7A4A58] mb-4">Empréstimos</h2>
          <form onSubmit={adicionarEmprestimo} className="space-y-3 mb-4">
            <input type="text" placeholder="Descrição" value={novoEmpDesc} onChange={(e) => setNovoEmpDesc(e.target.value)} className="w-full p-2 border border-gray-300 rounded-lg text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={novoEmpData} onChange={(e) => setNovoEmpData(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
              <input type="text" placeholder="Parc (Ex: 3/12)" value={novoEmpParc} onChange={(e) => setNovoEmpParc(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" step="0.01" placeholder="Total (R$)" value={novoEmpTotal} onChange={(e) => setNovoEmpTotal(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
              <input type="number" step="0.01" placeholder="Vlr Parcela (R$)" value={novoEmpValorParc} onChange={(e) => setNovoEmpValorParc(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <button type="submit" className="w-full bg-[#7A4A58] text-white font-medium p-2 rounded-xl hover:bg-[#633b47] transition text-sm">Adicionar Empréstimo</button>
          </form>
          <div className="divide-y divide-gray-100">
            {emprestimosFiltrados.map((emp) => (
              <div key={emp.id} className="py-2 flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium">{emp.descricao}</p>
                  <p className="text-xs text-gray-400">
                    Data: {formatDateBR(emp.data_lancamento)} | Parc: {emp.parcelas_restantes} | Total: R$ {toNum(emp.valor_total).toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-red-500">R$ {toNum(emp.valor_parcela).toFixed(2)}</span>
                  <button onClick={() => removerItem('emprestimos', emp.id, setEmprestimos)} className="text-red-400 text-xs hover:text-red-600">Excluir</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-[#D9C5CB]">
          <h2 className="text-lg font-bold text-[#7A4A58] mb-4">Compras Parceladas</h2>
          <form onSubmit={adicionarParcelamento} className="space-y-3 mb-4">
            <input type="text" placeholder="Descrição" value={novoParcDesc} onChange={(e) => setNovoParcDesc(e.target.value)} className="w-full p-2 border border-gray-300 rounded-lg text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={novoParcData} onChange={(e) => setNovoParcData(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
              <input type="text" placeholder="Parc (Ex: 2/10)" value={novoParcParc} onChange={(e) => setNovoParcParc(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" step="0.01" placeholder="Total (R$)" value={novoParcTotal} onChange={(e) => setNovoParcTotal(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
              <input type="number" step="0.01" placeholder="Vlr Parcela (R$)" value={novoParcValorParc} onChange={(e) => setNovoParcValorParc(e.target.value)} className="p-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <button type="submit" className="w-full bg-[#7A4A58] text-white font-medium p-2 rounded-xl hover:bg-[#633b47] transition text-sm">Adicionar Parcelamento</button>
          </form>
          <div className="divide-y divide-gray-100">
            {parcelamentosFiltrados.map((p) => (
              <div key={p.id} className="py-2 flex justify-between items-center text-sm">
                <div>
                  <p className="font-medium">{p.descricao}</p>
                  <p className="text-xs text-gray-400">
                    Data: {formatDateBR(p.data_lancamento)} | Parc: {p.parcelas_restantes} | Total: R$ {toNum(p.valor_total).toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-red-500">R$ {toNum(p.valor_parcela).toFixed(2)}</span>
                  <button onClick={() => removerItem('parcelamentos', p.id, setParcelamentos)} className="text-red-400 text-xs hover:text-red-600">Excluir</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}