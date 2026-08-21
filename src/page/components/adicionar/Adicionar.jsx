import React, {useState} from 'react';
import {Form, Button} from 'react-bootstrap';

function Adicionar({onAdicionar}){
    const [novoEvento, setNovoEvento] = useState({
        title: '',
        start: '',
        end: '',
        desc: '',
    });
    const [erro, setErro] = useState('');

    const handleChange = (e) =>{
        const {name,value} = e.target;
        setNovoEvento({...novoEvento, [name]:value});
        if (erro) setErro('');
    }

    const handleSubmit = async (e) =>{
        e.preventDefault();
        setErro('');
        if(novoEvento.title && novoEvento.start && novoEvento.end){
            const startDate = new Date(novoEvento.start);
            const endDate = new Date(novoEvento.end);

            if(startDate >= endDate){
                setErro('A data início deve ser anterior à data de término.');
                return;
            }

            // Verificar conflito de horário com eventos aprovados no back-end
            try {
                const resp = await fetch('http://localhost:5000/api/solicitacoes/aprovadas');
                if (resp.ok) {
                    const aprovados = await resp.json();
                    const conflito = aprovados.some(ev => {
                        const evInicio = new Date(ev.data_inicio);
                        const evFim = new Date(ev.data_termino);
                        return startDate < evFim && endDate > evInicio;
                    });

                    if (conflito) {
                        setErro('Horário indisponível! Já existe um evento agendado para este intervalo de horário.');
                        return;
                    }
                }
            } catch (error) {
                console.error('Erro ao verificar conflitos:', error);
            }

            await onAdicionar(novoEvento);
            setNovoEvento({
                title: '',
                start: '',
                end: '',
                desc: '',
            });
        }
    }

    return(
        <div className="adicionar p-3 rounded" style={{backgroundColor: '#1e1e2e', color:'#e0e0f0', border: '1px solid rgba(255,255,255,0.1)'}}>
            <h3 style={{fontWeight: 700, fontSize: '1.1rem', letterSpacing: '0.5px', marginBottom: '16px', color: '#fff'}}>
                <i className="bi bi-calendar-plus me-2" style={{color: '#0d6efd'}}></i>
                Adicionar Evento
            </h3>
            <Form onSubmit={handleSubmit}>
                <Form.Group controlId='formBasicTitle' className="mb-3">
                    <Form.Label style={{fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#aaa'}}>Título</Form.Label>
                    <Form.Control
                        type="text"
                        placeholder="Título do evento"
                        name="title"
                        value={novoEvento.title}
                        onChange={handleChange}
                        style={{background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px'}}
                    />
                </Form.Group>

                <Form.Group controlId='formBasicDesc' className="mb-3">
                    <Form.Label style={{fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#aaa'}}>Descrição</Form.Label>
                    <Form.Control
                        as="textarea"
                        rows={2}
                        placeholder="Descrição (opcional)"
                        name="desc"
                        value={novoEvento.desc}
                        onChange={handleChange}
                        style={{background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px', resize: 'none'}}
                    />
                </Form.Group>

                <Form.Group controlId="formBasicStart" className="mb-3">
                    <Form.Label style={{fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#aaa'}}>Início</Form.Label>
                    <Form.Control
                        type="datetime-local"
                        name="start"
                        value={novoEvento.start}
                        onChange={handleChange}
                        style={{background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px', colorScheme: 'dark'}}
                    />
                </Form.Group>

                <Form.Group controlId="formBasicEnd" className="mb-3">
                    <Form.Label style={{fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#aaa'}}>Término</Form.Label>
                    <Form.Control
                        type="datetime-local"
                        name="end"
                        value={novoEvento.end}
                        onChange={handleChange}
                        style={{background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px', colorScheme: 'dark'}}
                    />
                </Form.Group>

                {erro && (
                    <div className="alert py-2 mb-3 text-center" role="alert" style={{backgroundColor: 'rgba(220,53,69,0.15)', border: '1px solid rgba(220,53,69,0.3)', color: '#ff6b7a', fontSize: '0.85rem', borderRadius: '8px'}}>
                        <i className="bi bi-exclamation-triangle me-2"></i>
                        {erro}
                    </div>
                )}

                <Button
                    variant='success'
                    type='submit'
                    className="w-100 py-2"
                    style={{borderRadius: '8px', fontWeight: 600, letterSpacing: '0.5px'}}
                    disabled={!novoEvento.title || !novoEvento.start || !novoEvento.end}
                >
                    <i className="bi bi-send me-2"></i>
                    Salvar
                </Button>
            </Form>
        </div>
    )
}

export default Adicionar;