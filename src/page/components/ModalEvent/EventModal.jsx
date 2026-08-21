import React from 'react';
import { Modal, Button } from 'react-bootstrap';
import moment from 'moment';
import 'moment/locale/pt-br';

const EventModal = ({ evento, onClose }) => {
    const formatarData = (data) => {
        return moment(data).format('DD/MM/YYYY [às] HH:mm');
    };

    const corDaFaixa = evento.color || '#3174ad';

    return (
        <Modal show={true} onHide={onClose} centered>
            <Modal.Header style={{ background: '#1e1e2e', border: 'none', paddingBottom: '0', position: 'relative' }}>
                {/* Faixa colorida do evento */}
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: '4px',
                    backgroundColor: corDaFaixa,
                    borderRadius: '8px 8px 0 0'
                }}></div>

                <Modal.Title style={{ color: '#ffffff', fontWeight: 700, fontSize: '1.1rem', paddingTop: '12px' }}>
                    <i className="bi bi-calendar-event me-2" style={{ color: corDaFaixa }}></i>
                    {evento.title}
                </Modal.Title>

                {/* Botão de fechar (X) */}
                <Button
                    variant="link"
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '10px',
                        right: '12px',
                        color: '#888',
                        fontSize: '1.1rem',
                        padding: '4px 8px',
                        lineHeight: 1,
                        textDecoration: 'none'
                    }}
                    title="Fechar"
                >
                    <i className="bi bi-x-lg"></i>
                </Button>
            </Modal.Header>

            <Modal.Body style={{ background: '#1e1e2e', color: '#e0e0f0', paddingTop: '20px' }}>
                {evento.desc && (
                    <div className="mb-4">
                        <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#888', letterSpacing: '1px', marginBottom: '6px' }}>Descrição</p>
                        <p style={{ color: '#ccc', margin: 0, fontSize: '0.95rem' }}>{evento.desc}</p>
                    </div>
                )}

                <div className="d-flex gap-3 flex-wrap">
                    <div style={{ flex: 1, minWidth: '140px' }}>
                        <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#888', letterSpacing: '1px', marginBottom: '6px' }}>
                            <i className="bi bi-play-circle me-1"></i>Início
                        </p>
                        <p style={{ color: '#fff', margin: 0, fontWeight: 500 }}>{formatarData(evento.start)}</p>
                    </div>

                    <div style={{ flex: 1, minWidth: '140px' }}>
                        <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#888', letterSpacing: '1px', marginBottom: '6px' }}>
                            <i className="bi bi-stop-circle me-1"></i>Término
                        </p>
                        <p style={{ color: '#fff', margin: 0, fontWeight: 500 }}>{formatarData(evento.end)}</p>
                    </div>
                </div>

                {evento.tipo && (
                    <div className="mt-3">
                        <span style={{
                            background: 'rgba(255,255,255,0.08)',
                            color: '#bbb',
                            fontSize: '0.8rem',
                            padding: '4px 10px',
                            borderRadius: '20px',
                            display: 'inline-block'
                        }}>
                            {evento.tipo}
                        </span>
                    </div>
                )}
            </Modal.Body>

            <Modal.Footer style={{ background: '#1e1e2e', border: 'none', paddingTop: '0' }}>
                <Button
                    variant="outline-secondary"
                    onClick={onClose}
                    style={{ borderRadius: '8px', color: '#aaa', borderColor: 'rgba(255,255,255,0.1)' }}
                >
                    Fechar
                </Button>
            </Modal.Footer>
        </Modal>
    );
};

export default EventModal;