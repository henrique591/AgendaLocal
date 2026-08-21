import React, { useState } from 'react';
import { Form, Button, Alert } from 'react-bootstrap';
import './components/Components-Admin-css.css';

function AdminLogin({ onLoginSuccess, onBackToCalendar }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch('http://localhost:5000/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Sucesso
                onLoginSuccess();
            } else {
                setError(data.message || 'Credenciais inválidas. Tente novamente.');
            }
        } catch (err) {
            console.error('Erro ao fazer login:', err);
            setError('Erro ao conectar ao servidor. Verifique se o back-end está ativo.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container admin-body">
            <div className="login-card">
                <h2 className="login-title">Área Restrita</h2>
                <p className="login-subtitle">Acesse o Painel de Controle</p>

                {error && (
                    <Alert variant="danger" className="text-center py-2 mb-4" style={{ fontSize: '0.9rem' }}>
                        {error}
                    </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                    <Form.Group className="form-group-custom" controlId="formUsername">
                        <Form.Label className="form-label-custom">Nome de Usuário</Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="admin"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="form-control-custom"
                            required
                            disabled={loading}
                        />
                    </Form.Group>

                    <Form.Group className="form-group-custom" controlId="formPassword">
                        <Form.Label className="form-label-custom">Senha de Acesso</Form.Label>
                        <Form.Control
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="form-control-custom"
                            required
                            disabled={loading}
                        />
                    </Form.Group>

                    <div className="d-grid gap-2 mt-4">
                        <Button 
                            type="submit" 
                            className="btn-login-custom" 
                            disabled={loading}
                        >
                            {loading ? 'Entrando...' : 'Entrar'}
                        </Button>
                        
                        <Button 
                            variant="link" 
                            className="btn-back-custom mt-2" 
                            onClick={onBackToCalendar}
                            disabled={loading}
                        >
                            <i className="bi bi-arrow-left me-2"></i>
                            Voltar ao Calendário
                        </Button>
                    </div>
                </Form>
            </div>
        </div>
    );
}

export default AdminLogin;
