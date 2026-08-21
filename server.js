const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const dbPath = path.resolve(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Erro ao conectar ao banco de dados SQLite:', err.message);
    } else {
        console.log('Conectado ao banco de dados SQLite.');
        initializeDatabase();
    }
});

function initializeDatabase() {
    db.serialize(() => {
        // Criar tabela Solicitacoes se não existir
        db.run(`
            CREATE TABLE IF NOT EXISTS Solicitacoes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                titulo TEXT NOT NULL,
                data_inicio TEXT NOT NULL,
                data_termino TEXT NOT NULL,
                descricao TEXT,
                cor TEXT,
                tipo TEXT,
                status TEXT DEFAULT 'pendente',
                data_criacao TEXT DEFAULT CURRENT_TIMESTAMP
            )
        `, (err) => {
            if (err) {
                console.error('Erro ao criar tabela Solicitacoes:', err.message);
            } else {
                console.log('Tabela Solicitacoes verificada/criada.');
                migrateOldEvents();
            }
        });
    });
}

function migrateOldEvents() {
    // Verificar se a tabela 'Solicitacoes' está vazia
    db.get("SELECT COUNT(*) as count FROM Solicitacoes", (err, row) => {
        if (err) {
            console.error('Erro ao verificar registros em Solicitacoes:', err.message);
            return;
        }

        if (row && row.count === 0) {
            // Verificar se a tabela antiga 'events' existe e tem registros
            db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='events'", (err, tableRow) => {
                if (err) {
                    console.error('Erro ao verificar tabela events:', err.message);
                    return;
                }

                if (tableRow) {
                    console.log('Tabela events encontrada. Iniciando migração de eventos...');
                    db.all("SELECT * FROM events", (err, events) => {
                        if (err) {
                            console.error('Erro ao ler tabela events:', err.message);
                            return;
                        }

                        if (events && events.length > 0) {
                            db.serialize(() => {
                                const stmt = db.prepare(`
                                    INSERT INTO Solicitacoes (id, titulo, data_inicio, data_termino, descricao, cor, tipo, status)
                                    VALUES (?, ?, ?, ?, ?, ?, ?, 'aprovado')
                                `);
                                events.forEach(event => {
                                    stmt.run(event.id, event.title, event.start, event.end, event.desc, event.color, event.tipo);
                                });
                                stmt.finalize((err) => {
                                    if (err) {
                                        console.error('Erro ao finalizar inserção de migração:', err.message);
                                    } else {
                                        console.log(`${events.length} eventos migrados da tabela 'events' para 'Solicitacoes' com status 'aprovado'.`);
                                    }
                                });
                            });
                        }
                    });
                }
            });
        }
    });
}

// Rota de Login do Administrador
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (username === 'admin' && password === 'admin') {
        res.json({ success: true, token: 'fake-admin-jwt-token' });
    } else {
        res.status(401).json({ success: false, message: 'Usuário ou senha incorretos' });
    }
});

// Buscar agendamentos aprovados (para exibir no calendário principal)
app.get('/api/solicitacoes/aprovadas', (req, res) => {
    db.all("SELECT * FROM Solicitacoes WHERE status = 'aprovado'", (err, rows) => {
        if (err) {
            console.error('Erro ao obter solicitações aprovadas:', err.message);
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Buscar agendamentos pendentes com detecção de conflito
app.get('/api/solicitacoes/pendentes', (req, res) => {
    db.all("SELECT * FROM Solicitacoes WHERE status = 'pendente' ORDER BY data_criacao DESC", (err, pendentes) => {
        if (err) {
            console.error('Erro ao obter solicitações pendentes:', err.message);
            return res.status(500).json({ error: err.message });
        }

        // Para cada pendente, verificar se há conflito com eventos aprovados
        db.all("SELECT * FROM Solicitacoes WHERE status = 'aprovado'", (err2, aprovados) => {
            if (err2) {
                return res.json(pendentes); // retorna sem conflito se falhar
            }

            const pendentesComConflito = pendentes.map(pendente => {
                const inicioPendente = new Date(pendente.data_inicio);
                const fimPendente = new Date(pendente.data_termino);

                const conflito = aprovados.find(ap => {
                    const inicioAp = new Date(ap.data_inicio);
                    const fimAp = new Date(ap.data_termino);
                    return inicioPendente < fimAp && fimPendente > inicioAp;
                });

                return {
                    ...pendente,
                    conflito: conflito ? {
                        id: conflito.id,
                        titulo: conflito.titulo,
                        data_inicio: conflito.data_inicio,
                        data_termino: conflito.data_termino
                    } : null
                };
            });

            res.json(pendentesComConflito);
        });
    });
});

// Buscar agendamentos reprovados
app.get('/api/solicitacoes/reprovadas', (req, res) => {
    db.all("SELECT * FROM Solicitacoes WHERE status = 'reprovado' ORDER BY data_inicio DESC", (err, rows) => {
        if (err) {
            console.error('Erro ao obter solicitações reprovadas:', err.message);
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Criar nova solicitação (status padrão 'pendente')
// Buscar TODOS os agendamentos (para o painel admin - aba "Todos os Eventos")
app.get('/api/solicitacoes', (req, res) => {
    db.all("SELECT * FROM Solicitacoes ORDER BY data_inicio DESC", (err, rows) => {
        if (err) {
            console.error('Erro ao obter todas as solicitações:', err.message);
            res.status(500).json({ error: err.message });
        } else {
            res.json(rows);
        }
    });
});

// Criar nova solicitação (status padrão 'pendente')
app.post('/api/solicitacoes', (req, res) => {
    const { titulo, data_inicio, data_termino, descricao, cor, tipo } = req.body;
    if (!titulo || !data_inicio || !data_termino) {
        return res.status(400).json({ error: 'Título, data de início e de término são obrigatórios.' });
    }

    db.run(`
        INSERT INTO Solicitacoes (titulo, data_inicio, data_termino, descricao, cor, tipo, status)
        VALUES (?, ?, ?, ?, ?, ?, 'pendente')
    `, [titulo, data_inicio, data_termino, descricao || null, cor || '#3174ad', tipo || null], function(err) {
        if (err) {
            console.error('Erro ao inserir nova solicitação:', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ id: this.lastID, message: 'Solicitação criada com sucesso' });
    });
});

// Atualizar status de uma solicitação (Aprovar / Reprovar)
app.put('/api/solicitacoes/:id/status', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!['aprovado', 'reprovado', 'pendente'].includes(status)) {
        return res.status(400).json({ error: 'Status inválido.' });
    }

    db.run(`UPDATE Solicitacoes SET status = ? WHERE id = ?`, [status, id], function(err) {
        if (err) {
            console.error('Erro ao atualizar status da solicitação:', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: `Solicitação ${id} atualizada para ${status}.` });
    });
});

// Deletar agendamento (usado caso o calendário queira deletar um evento aprovado)
app.delete('/api/solicitacoes/:id', (req, res) => {
    const { id } = req.params;
    db.run("DELETE FROM Solicitacoes WHERE id = ?", [id], function(err) {
        if (err) {
            console.error('Erro ao deletar solicitação:', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: `Solicitação ${id} removida com sucesso.` });
    });
});

// Atualizar agendamento completo (usado pelo calendário para drag-n-drop ou edição)
app.put('/api/solicitacoes/:id', (req, res) => {
    const { id } = req.params;
    const { titulo, data_inicio, data_termino, descricao, cor, tipo, status } = req.body;

    db.run(`
        UPDATE Solicitacoes
        SET titulo = COALESCE(?, titulo),
            data_inicio = COALESCE(?, data_inicio),
            data_termino = COALESCE(?, data_termino),
            descricao = COALESCE(?, descricao),
            cor = COALESCE(?, cor),
            tipo = COALESCE(?, tipo),
            status = COALESCE(?, status)
        WHERE id = ?
    `, [titulo, data_inicio, data_termino, descricao, cor, tipo, status, id], function(err) {
        if (err) {
            console.error('Erro ao atualizar solicitação:', err.message);
            return res.status(500).json({ error: err.message });
        }
        res.json({ message: `Solicitação ${id} atualizada com sucesso.` });
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
