import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Container, Alert, Form } from 'react-bootstrap';
import moment from 'moment';
import 'moment/locale/pt-br';
import './components/Components-Admin-css.css';

const ABA_PENDENTES  = 'pendentes';
const ABA_TODOS      = 'todos';
const ABA_REPROVADOS = 'reprovados';

/* ──────────────── helpers ──────────────── */
const formatarData    = (d) => moment(d).format('DD/MM/YYYY [às] HH:mm');
const formatarInput   = (d) => moment(d).format('YYYY-MM-DDTHH:mm');
const temConflito = (novoInicio, novoFim, lista, ignorarId = null) =>
    lista.find(ev => {
        if (ev.id === ignorarId) return false;
        const i = new Date(ev.data_inicio);
        const f = new Date(ev.data_termino);
        return new Date(novoInicio) < f && new Date(novoFim) > i;
    });

/* ──────────────── badge status ──────────────── */
const BadgeStatus = ({ status }) => {
    const map = {
        aprovado:  { cor: '#28a745', label: 'Aprovado'  },
        pendente:  { cor: '#ffc107', label: 'Pendente'  },
        reprovado: { cor: '#dc3545', label: 'Reprovado' },
    };
    const { cor, label } = map[status] || { cor: '#888', label: status };
    return (
        <span style={{
            backgroundColor: `${cor}22`, color: cor,
            border: `1px solid ${cor}55`, borderRadius: '20px',
            padding: '3px 10px', fontSize: '0.75rem', fontWeight: 600,
        }}>
            {label}
        </span>
    );
};

/* ──────────────── estilos compartilhados ──────────────── */
const inputStyle = {
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.15)',
    color: '#fff',
    borderRadius: '6px',
};
const btnTab = (ativo) => ({
    background: 'none', border: 'none',
    borderBottom: ativo ? '2px solid #0d6efd' : '2px solid transparent',
    color: ativo ? '#fff' : '#888',
    padding: '10px 20px', cursor: 'pointer',
    fontWeight: 600, fontSize: '0.9rem', transition: 'all 0.2s',
    whiteSpace: 'nowrap',
});

/* ══════════════════════════════════════════════════════════
   COMPONENTE PRINCIPAL
══════════════════════════════════════════════════════════ */
function AdminDashboard({ onLogout }) {
    const [abaAtiva,    setAbaAtiva]    = useState(ABA_PENDENTES);
    const [pendentes,   setPendentes]   = useState([]);
    const [todos,       setTodos]       = useState([]);
    const [reprovados,  setReprovados]  = useState([]);
    const [aprovados,   setAprovados]   = useState([]); // usado para conflito no "Reativar"
    const [loading,     setLoading]     = useState(false);
    const [error,       setError]       = useState('');
    const [message,     setMessage]     = useState('');

    // edição inline (aba Todos)
    const [editandoId,  setEditandoId]  = useState(null);
    const [editForm,    setEditForm]    = useState({});

    // modal de conflito (aba Pendentes)
    const [conflito,    setConflito]    = useState(null); // { pendente, eventoExistente }

    // modal de conflito no Reativar (aba Reprovados)
    const [reativarConflito, setReativarConflito] = useState(null); // { reprovado, eventoExistente }

    /* ── notificações ── */
    const showMsg = (msg, isError = false) => {
        isError ? setError(msg) : setMessage(msg);
        if (isError) setMessage(''); else setError('');
        setTimeout(() => { setError(''); setMessage(''); }, 5000);
    };

    /* ── fetches ── */
    const fetchPendentes = useCallback(async () => {
        setLoading(true);
        try {
            const r = await fetch('http://localhost:5000/api/solicitacoes/pendentes');
            if (r.ok) setPendentes(await r.json());
            else showMsg('Erro ao carregar pendentes.', true);
        } catch { showMsg('Erro de conexão.', true); }
        finally { setLoading(false); }
    }, []);

    const fetchTodos = useCallback(async () => {
        setLoading(true);
        try {
            const r = await fetch('http://localhost:5000/api/solicitacoes');
            if (r.ok) setTodos(await r.json());
            else showMsg('Erro ao carregar eventos.', true);
        } catch { showMsg('Erro de conexão.', true); }
        finally { setLoading(false); }
    }, []);

    const fetchReprovados = useCallback(async () => {
        setLoading(true);
        try {
            const r = await fetch('http://localhost:5000/api/solicitacoes/reprovadas');
            if (r.ok) setReprovados(await r.json());
            else showMsg('Erro ao carregar reprovados.', true);
        } catch { showMsg('Erro de conexão.', true); }
        finally { setLoading(false); }
    }, []);

    const fetchAprovados = useCallback(async () => {
        try {
            const r = await fetch('http://localhost:5000/api/solicitacoes/aprovadas');
            if (r.ok) setAprovados(await r.json());
        } catch {}
    }, []);

    useEffect(() => {
        if (abaAtiva === ABA_PENDENTES)  fetchPendentes();
        if (abaAtiva === ABA_TODOS)      fetchTodos();
        if (abaAtiva === ABA_REPROVADOS) { fetchReprovados(); fetchAprovados(); }
    }, [abaAtiva, fetchPendentes, fetchTodos, fetchReprovados, fetchAprovados]);

    /* ── helpers de API ── */
    const setStatus = async (id, status) => {
        const r = await fetch(`http://localhost:5000/api/solicitacoes/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
        });
        return r.ok;
    };

    /* ══════════════════════ ABA PENDENTES ══════════════════════ */
    const handleAprovar = async (solicitacao) => {
        // Se tem conflito, abre modal de decisão
        if (solicitacao.conflito) {
            setConflito({ pendente: solicitacao, eventoExistente: solicitacao.conflito });
            return;
        }
        if (await setStatus(solicitacao.id, 'aprovado')) {
            showMsg('✓ Solicitação aprovada!');
            setPendentes(p => p.filter(s => s.id !== solicitacao.id));
        } else showMsg('Erro ao aprovar.', true);
    };

    const handleReprovar = async (id) => {
        if (await setStatus(id, 'reprovado')) {
            showMsg('Solicitação reprovada.');
            setPendentes(p => p.filter(s => s.id !== id));
        } else showMsg('Erro ao reprovar.', true);
    };

    // Conflito → Admin escolhe "Recusar (novo)" ou "Substituir (aprova novo, reprova existente)"
    const handleConflito_Recusar = async () => {
        if (await setStatus(conflito.pendente.id, 'reprovado')) {
            showMsg('Solicitação recusada.');
            setPendentes(p => p.filter(s => s.id !== conflito.pendente.id));
        }
        setConflito(null);
    };

    const handleConflito_Substituir = async () => {
        const ok1 = await setStatus(conflito.eventoExistente.id, 'reprovado');
        const ok2 = await setStatus(conflito.pendente.id, 'aprovado');
        if (ok1 && ok2) {
            showMsg('✓ Novo evento aprovado. Evento anterior reprovado.');
            setPendentes(p => p.filter(s => s.id !== conflito.pendente.id));
        } else showMsg('Erro ao substituir.', true);
        setConflito(null);
    };

    /* ══════════════════════ ABA TODOS ══════════════════════ */
    const iniciarEdicao = (ev) => {
        setEditandoId(ev.id);
        setEditForm({
            titulo:       ev.titulo,
            data_inicio:  formatarInput(ev.data_inicio),
            data_termino: formatarInput(ev.data_termino),
            cor:          ev.cor || '#3174ad',
        });
    };
    const cancelarEdicao = () => { setEditandoId(null); setEditForm({}); };

    const salvarEdicao = async (id) => {
        try {
            const r = await fetch(`http://localhost:5000/api/solicitacoes/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    titulo:       editForm.titulo,
                    data_inicio:  editForm.data_inicio,
                    data_termino: editForm.data_termino,
                    cor:          editForm.cor,
                }),
            });
            if (r.ok) { showMsg('✓ Evento atualizado!'); setEditandoId(null); fetchTodos(); }
            else showMsg('Erro ao salvar.', true);
        } catch { showMsg('Erro de conexão.', true); }
    };

    const handleDeletar = async (id) => {
        if (!window.confirm('Remover permanentemente?')) return;
        const r = await fetch(`http://localhost:5000/api/solicitacoes/${id}`, { method: 'DELETE' });
        if (r.ok) { showMsg('Evento removido.'); setTodos(t => t.filter(x => x.id !== id)); }
        else showMsg('Erro ao remover.', true);
    };

    /* ══════════════════════ ABA REPROVADOS ══════════════════════ */
    const handleReativar = async (reprovado) => {
        // Verificar conflito com aprovados atuais
        const ev = temConflito(reprovado.data_inicio, reprovado.data_termino, aprovados, reprovado.id);
        if (ev) {
            setReativarConflito({
                reprovado,
                eventoExistente: { id: ev.id, titulo: ev.titulo, data_inicio: ev.data_inicio, data_termino: ev.data_termino }
            });
            return;
        }
        if (await setStatus(reprovado.id, 'aprovado')) {
            showMsg('✓ Evento reativado e aprovado!');
            setReprovados(r => r.filter(x => x.id !== reprovado.id));
            fetchAprovados();
        } else showMsg('Erro ao reativar.', true);
    };

    const handleReativar_Substituir = async () => {
        const ok1 = await setStatus(reativarConflito.eventoExistente.id, 'reprovado');
        const ok2 = await setStatus(reativarConflito.reprovado.id, 'aprovado');
        if (ok1 && ok2) {
            showMsg('✓ Evento reativado. Evento conflitante reprovado.');
            setReprovados(r => r.filter(x => x.id !== reativarConflito.reprovado.id));
            fetchAprovados();
        } else showMsg('Erro ao substituir.', true);
        setReativarConflito(null);
    };

    const handleReativar_Cancelar = () => setReativarConflito(null);

    /* ══════════════════════ RENDER ══════════════════════ */
    return (
        <div className="dashboard-container admin-body">
            <Container fluid style={{ maxWidth: '1200px' }}>

                {/* ── Header ── */}
                <div className="dashboard-header">
                    <div>
                        <h1 className="dashboard-title">Dashboard</h1>
                        <p className="text-muted m-0" style={{ fontSize: '0.9rem' }}>Painel de Controle de Agendamentos</p>
                    </div>
                    <Button onClick={onLogout} className="btn-logout-custom">
                        <i className="bi bi-box-arrow-left me-2"></i>Sair
                    </Button>
                </div>

                {/* ── Alertas ── */}
                {message && <Alert variant="success" dismissible onClose={() => setMessage('')} className="py-2 text-center">{message}</Alert>}
                {error   && <Alert variant="danger"  dismissible onClose={() => setError('')}   className="py-2 text-center">{error}</Alert>}

                {/* ── Modal de Conflito (Aba Pendentes) ── */}
                {conflito && (
                    <div style={{
                        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
                    }}>
                        <div style={{
                            background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '14px', padding: '32px', maxWidth: '480px', width: '90%',
                            boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                                <i className="bi bi-exclamation-triangle-fill" style={{ color: '#ffc107', fontSize: '1.5rem' }}></i>
                                <h5 style={{ color: '#fff', margin: 0, fontWeight: 700 }}>Conflito de Horário Detectado</h5>
                            </div>
                            <p style={{ color: '#bbb', fontSize: '0.9rem', marginBottom: '16px' }}>
                                A solicitação <strong style={{ color: '#fff' }}>"{conflito.pendente.titulo}"</strong> conflita com o evento já aprovado:
                            </p>
                            <div style={{ background: 'rgba(220,53,69,0.1)', border: '1px solid rgba(220,53,69,0.3)', borderRadius: '8px', padding: '12px 16px', marginBottom: '24px' }}>
                                <p style={{ color: '#ff6b7a', fontWeight: 600, margin: '0 0 4px' }}>
                                    <i className="bi bi-calendar-x me-2"></i>{conflito.eventoExistente.titulo}
                                </p>
                                <p style={{ color: '#999', margin: 0, fontSize: '0.85rem' }}>
                                    {formatarData(conflito.eventoExistente.data_inicio)} → {formatarData(conflito.eventoExistente.data_termino)}
                                </p>
                            </div>
                            <p style={{ color: '#aaa', fontSize: '0.85rem', marginBottom: '20px' }}>
                                Como deseja proceder?
                            </p>
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <Button
                                    onClick={handleConflito_Recusar}
                                    style={{ background: 'rgba(220,53,69,0.15)', border: '1px solid rgba(220,53,69,0.4)', color: '#dc3545', borderRadius: '8px', fontWeight: 600, flex: 1 }}
                                >
                                    <i className="bi bi-x-circle me-2"></i>Recusar Solicitação
                                </Button>
                                <Button
                                    onClick={handleConflito_Substituir}
                                    style={{ background: 'rgba(40,167,69,0.15)', border: '1px solid rgba(40,167,69,0.4)', color: '#28a745', borderRadius: '8px', fontWeight: 600, flex: 1 }}
                                >
                                    <i className="bi bi-arrow-left-right me-2"></i>Substituir Evento
                                </Button>
                            </div>
                            <Button
                                variant="link"
                                onClick={() => setConflito(null)}
                                style={{ color: '#666', marginTop: '12px', display: 'block', width: '100%', textAlign: 'center' }}
                            >
                                Cancelar
                            </Button>
                        </div>
                    </div>
                )}

                {/* ── Modal de Conflito (Reativar) ── */}
                {reativarConflito && (
                    <div style={{
                        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999
                    }}>
                        <div style={{
                            background: '#1e1e2e', border: '1px solid rgba(255,255,255,0.1)',
                            borderRadius: '14px', padding: '32px', maxWidth: '480px', width: '90%',
                            boxShadow: '0 20px 60px rgba(0,0,0,0.5)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
                                <i className="bi bi-exclamation-triangle-fill" style={{ color: '#ffc107', fontSize: '1.5rem' }}></i>
                                <h5 style={{ color: '#fff', margin: 0, fontWeight: 700 }}>Conflito ao Reativar</h5>
                            </div>
                            <p style={{ color: '#bbb', fontSize: '0.9rem', marginBottom: '16px' }}>
                                O horário de <strong style={{ color: '#fff' }}>"{reativarConflito.reprovado.titulo}"</strong> conflita com:
                            </p>
                            <div style={{ background: 'rgba(220,53,69,0.1)', border: '1px solid rgba(220,53,69,0.3)', borderRadius: '8px', padding: '12px 16px', marginBottom: '24px' }}>
                                <p style={{ color: '#ff6b7a', fontWeight: 600, margin: '0 0 4px' }}>
                                    <i className="bi bi-calendar-x me-2"></i>{reativarConflito.eventoExistente.titulo}
                                </p>
                                <p style={{ color: '#999', margin: 0, fontSize: '0.85rem' }}>
                                    {formatarData(reativarConflito.eventoExistente.data_inicio)} → {formatarData(reativarConflito.eventoExistente.data_termino)}
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                <Button
                                    onClick={handleReativar_Cancelar}
                                    style={{ background: 'rgba(108,117,125,0.15)', border: '1px solid rgba(108,117,125,0.4)', color: '#aaa', borderRadius: '8px', fontWeight: 600, flex: 1 }}
                                >
                                    <i className="bi bi-x me-2"></i>Cancelar Reativação
                                </Button>
                                <Button
                                    onClick={handleReativar_Substituir}
                                    style={{ background: 'rgba(40,167,69,0.15)', border: '1px solid rgba(40,167,69,0.4)', color: '#28a745', borderRadius: '8px', fontWeight: 600, flex: 1 }}
                                >
                                    <i className="bi bi-arrow-left-right me-2"></i>Substituir e Reativar
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── Abas ── */}
                <div style={{ display: 'flex', gap: '0', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.08)', overflowX: 'auto' }}>
                    <button onClick={() => setAbaAtiva(ABA_PENDENTES)} style={btnTab(abaAtiva === ABA_PENDENTES)}>
                        <i className="bi bi-hourglass-split me-2"></i>
                        Pendentes
                        {pendentes.length > 0 && (
                            <span style={{ background: '#dc3545', color: '#fff', borderRadius: '50%', width: '20px', height: '20px', fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginLeft: '8px' }}>
                                {pendentes.length}
                            </span>
                        )}
                    </button>
                    <button onClick={() => setAbaAtiva(ABA_TODOS)} style={btnTab(abaAtiva === ABA_TODOS)}>
                        <i className="bi bi-calendar3 me-2"></i>Todos os Eventos
                    </button>
                    <button onClick={() => setAbaAtiva(ABA_REPROVADOS)} style={btnTab(abaAtiva === ABA_REPROVADOS)}>
                        <i className="bi bi-archive me-2"></i>Histórico / Reprovados
                    </button>
                </div>

                {/* ── Conteúdo ── */}
                <div className="dashboard-card">
                    {loading ? (
                        <div className="empty-state">
                            <div className="spinner-border text-primary" role="status"><span className="visually-hidden">Carregando...</span></div>
                            <p className="mt-3">Carregando...</p>
                        </div>

                    ) : abaAtiva === ABA_PENDENTES ? (
                        /* ════ ABA PENDENTES ════ */
                        pendentes.length === 0 ? (
                            <div className="empty-state">
                                <i className="bi bi-calendar-check"></i>
                                <h4>Nenhuma solicitação pendente</h4>
                                <p className="text-muted">Tudo em dia!</p>
                            </div>
                        ) : (
                            <Table responsive className="table-custom">
                                <thead>
                                    <tr>
                                        <th>Título</th>
                                        <th>Início</th>
                                        <th>Término</th>
                                        <th>Status</th>
                                        <th className="text-end">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pendentes.map(s => (
                                        <tr key={s.id} style={s.conflito ? { background: 'rgba(220,53,69,0.04)' } : {}}>
                                            <td>
                                                <span style={{ color: '#fff', fontWeight: 500 }}>{s.titulo}</span>
                                                {s.conflito && (
                                                    <div style={{ marginTop: '6px', display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(220,53,69,0.12)', border: '1px solid rgba(220,53,69,0.3)', borderRadius: '6px', padding: '4px 10px' }}>
                                                        <i className="bi bi-exclamation-triangle-fill" style={{ color: '#ffc107', fontSize: '0.8rem' }}></i>
                                                        <span style={{ color: '#ff9999', fontSize: '0.78rem', fontWeight: 600 }}>
                                                            Conflito com: "{s.conflito.titulo}"
                                                        </span>
                                                    </div>
                                                )}
                                            </td>
                                            <td style={{ color: '#bbb' }}>{formatarData(s.data_inicio)}</td>
                                            <td style={{ color: '#bbb' }}>{formatarData(s.data_termino)}</td>
                                            <td>
                                                {s.conflito
                                                    ? <span style={{ background: 'rgba(220,53,69,0.15)', color: '#dc3545', border: '1px solid rgba(220,53,69,0.3)', borderRadius: '20px', padding: '3px 10px', fontSize: '0.75rem', fontWeight: 600 }}>⚠ Conflito</span>
                                                    : <BadgeStatus status="pendente" />
                                                }
                                            </td>
                                            <td className="text-end" style={{ whiteSpace: 'nowrap' }}>
                                                <Button
                                                    onClick={() => handleAprovar(s)}
                                                    className="btn-action btn-action-approve me-2"
                                                    title={s.conflito ? 'Verificar conflito antes de aprovar' : 'Aprovar'}
                                                >
                                                    <i className="bi bi-check-lg me-1"></i>
                                                    {s.conflito ? 'Resolver' : 'Aprovar'}
                                                </Button>
                                                <Button onClick={() => handleReprovar(s.id)} className="btn-action btn-action-reject">
                                                    <i className="bi bi-x-lg me-1"></i>Reprovar
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )

                    ) : abaAtiva === ABA_TODOS ? (
                        /* ════ ABA TODOS ════ */
                        todos.length === 0 ? (
                            <div className="empty-state">
                                <i className="bi bi-database"></i>
                                <h4>Nenhum evento encontrado</h4>
                            </div>
                        ) : (
                            <Table responsive className="table-custom">
                                <thead>
                                    <tr>
                                        <th>Cor</th>
                                        <th>Título</th>
                                        <th>Início</th>
                                        <th>Término</th>
                                        <th>Status</th>
                                        <th className="text-end">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {todos.map(ev => (
                                        <tr key={ev.id}>
                                            {editandoId === ev.id ? (
                                                <>
                                                    <td>
                                                        <Form.Control type="color" value={editForm.cor}
                                                            onChange={e => setEditForm({ ...editForm, cor: e.target.value })}
                                                            style={{ width: '40px', height: '32px', padding: '2px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '6px', cursor: 'pointer' }} />
                                                    </td>
                                                    <td>
                                                        <Form.Control type="text" value={editForm.titulo}
                                                            onChange={e => setEditForm({ ...editForm, titulo: e.target.value })}
                                                            style={inputStyle} />
                                                    </td>
                                                    <td>
                                                        <Form.Control type="datetime-local" value={editForm.data_inicio}
                                                            onChange={e => setEditForm({ ...editForm, data_inicio: e.target.value })}
                                                            style={{ ...inputStyle, colorScheme: 'dark' }} />
                                                    </td>
                                                    <td>
                                                        <Form.Control type="datetime-local" value={editForm.data_termino}
                                                            onChange={e => setEditForm({ ...editForm, data_termino: e.target.value })}
                                                            style={{ ...inputStyle, colorScheme: 'dark' }} />
                                                    </td>
                                                    <td><BadgeStatus status={ev.status} /></td>
                                                    <td className="text-end" style={{ whiteSpace: 'nowrap' }}>
                                                        <Button onClick={() => salvarEdicao(ev.id)} size="sm"
                                                            style={{ background: '#28a745', border: 'none', borderRadius: '6px', marginRight: '6px', fontWeight: 600 }}>
                                                            <i className="bi bi-check2 me-1"></i>Salvar
                                                        </Button>
                                                        <Button onClick={cancelarEdicao} size="sm" variant="outline-secondary" style={{ borderRadius: '6px' }}>
                                                            Cancelar
                                                        </Button>
                                                    </td>
                                                </>
                                            ) : (
                                                <>
                                                    <td>
                                                        <span style={{ display: 'inline-block', width: '20px', height: '20px', backgroundColor: ev.cor || '#3174ad', borderRadius: '4px', border: '2px solid rgba(255,255,255,0.15)' }}></span>
                                                    </td>
                                                    <td style={{ color: '#fff', fontWeight: 500 }}>{ev.titulo}</td>
                                                    <td style={{ color: '#bbb' }}>{formatarData(ev.data_inicio)}</td>
                                                    <td style={{ color: '#bbb' }}>{formatarData(ev.data_termino)}</td>
                                                    <td><BadgeStatus status={ev.status} /></td>
                                                    <td className="text-end" style={{ whiteSpace: 'nowrap' }}>
                                                        <Button onClick={() => iniciarEdicao(ev)} size="sm"
                                                            style={{ background: 'rgba(13,110,253,0.15)', border: '1px solid rgba(13,110,253,0.3)', color: '#0d6efd', borderRadius: '6px', marginRight: '6px', fontWeight: 600 }}>
                                                            <i className="bi bi-pencil me-1"></i>Editar
                                                        </Button>
                                                        <Button onClick={() => handleDeletar(ev.id)} size="sm" className="btn-action btn-action-reject" style={{ fontSize: '0.8rem' }}>
                                                            <i className="bi bi-trash me-1"></i>Remover
                                                        </Button>
                                                    </td>
                                                </>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )

                    ) : (
                        /* ════ ABA REPROVADOS ════ */
                        reprovados.length === 0 ? (
                            <div className="empty-state">
                                <i className="bi bi-archive"></i>
                                <h4>Nenhum evento reprovado</h4>
                                <p className="text-muted">O histórico de eventos recusados aparecerá aqui.</p>
                            </div>
                        ) : (
                            <Table responsive className="table-custom">
                                <thead>
                                    <tr>
                                        <th>Título</th>
                                        <th>Início</th>
                                        <th>Término</th>
                                        <th className="text-end">Ação</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reprovados.map(ev => (
                                        <tr key={ev.id} style={{ opacity: 0.8 }}>
                                            <td style={{ color: '#ccc' }}>{ev.titulo}</td>
                                            <td style={{ color: '#999' }}>{formatarData(ev.data_inicio)}</td>
                                            <td style={{ color: '#999' }}>{formatarData(ev.data_termino)}</td>
                                            <td className="text-end">
                                                <Button
                                                    onClick={() => handleReativar(ev)}
                                                    size="sm"
                                                    style={{ background: 'rgba(23,162,184,0.15)', border: '1px solid rgba(23,162,184,0.35)', color: '#17a2b8', borderRadius: '6px', fontWeight: 600 }}
                                                >
                                                    <i className="bi bi-arrow-counterclockwise me-1"></i>Reativar
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </Table>
                        )
                    )}
                </div>
            </Container>
        </div>
    );
}

export default AdminDashboard;
