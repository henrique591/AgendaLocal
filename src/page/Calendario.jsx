import React, { useState, useEffect } from 'react';
import moment from 'moment';
import 'moment/locale/pt-br';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './components/Components-Calendario-css.css';
import { Button } from 'react-bootstrap';

import EventModal from './components/ModalEvent/EventModal';
import Adicionar from './components/adicionar/Adicionar';
import CustomTollbar from './components/CustomCalendar/CustomTollbar';

moment.locale('pt-br');

const messagesPtBr = {
    allDay: 'Dia inteiro',
    previous: 'Anterior',
    next: 'Próximo',
    today: 'Hoje',
    month: 'Mês',
    week: 'Semana',
    work_week: 'Semana de Trabalho',
    day: 'Dia',
    agenda: 'Agenda',
    date: 'Data',
    time: 'Hora',
    event: 'Evento',
    noEventsInRange: 'Não há eventos neste período.',
    showMore: (total) => `+ ${total} mais`,
};

const localizer = momentLocalizer(moment);

function Calendario({ onLoginClick }) {
    const [eventos, setEventos] = useState([]);
    const [eventoSelecionado, SeteventoSelecionado] = useState(null);

    const fetchEventos = async () => {
        try {
            const response = await fetch('http://localhost:5000/api/solicitacoes/aprovadas');
            if (response.ok) {
                const data = await response.json();
                const parsedEvents = data.map(event => ({
                    id: event.id,
                    title: event.titulo,
                    start: new Date(event.data_inicio),
                    end: new Date(event.data_termino),
                    desc: event.descricao || '',
                    color: event.cor || '#3174ad',
                    tipo: event.tipo || '',
                    status: event.status
                }));
                setEventos(parsedEvents);
            } else {
                console.error('Erro ao buscar eventos aprovados');
            }
        } catch (error) {
            console.error('Erro de conexão ao buscar eventos:', error);
        }
    };

    useEffect(() => {
        fetchEventos();
    }, []);

    const eventStyle = (event) => ({
        style: {
            backgroundColor: event.color,
            borderRadius: '4px',
            border: 'none',
            padding: '2px 6px',
        },
    });

    const handleEventClick = (evento) => {
        SeteventoSelecionado(evento);
    };

    const handleEventClose = () => {
        SeteventoSelecionado(null);
    };

    const handleAdicionar = async (novoEvento) => {
        try {
            const response = await fetch('http://localhost:5000/api/solicitacoes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    titulo: novoEvento.title,
                    data_inicio: novoEvento.start,
                    data_termino: novoEvento.end,
                    descricao: novoEvento.desc,
                }),
            });
            if (response.ok) {
                alert('Solicitação de agendamento enviada para aprovação!');
            } else {
                alert('Erro ao enviar solicitação.');
            }
        } catch (error) {
            console.error('Erro ao salvar solicitação:', error);
            alert('Erro de conexão com o servidor.');
        }
    };

    return (
        <div className='tela'>
            <div className='toolbar p-4'>
                <Adicionar onAdicionar={handleAdicionar} />

                {/* Placeholder Filtro */}
                <div className="p-3 rounded mt-3 text-center" style={{ backgroundColor: '#1a1a2e', color: '#666', border: '1px dashed rgba(255,255,255,0.1)' }}>
                    <i className="bi bi-filter-circle fs-4 mb-1 d-block" style={{ color: '#444' }}></i>
                    <small style={{ fontSize: '0.8rem' }}>Filtros Indisponíveis</small>
                </div>

                {/* Botão de Login */}
                <Button
                    variant='primary'
                    onClick={onLoginClick}
                    className="w-100 mt-4 py-2"
                    style={{ borderRadius: '8px', fontSize: '0.95rem', letterSpacing: '1px', fontWeight: 600 }}
                >
                    <i className="bi bi-box-arrow-in-right me-2"></i>
                    Login Administrador
                </Button>
            </div>

            <div className='calendario'>
                <Calendar
                    defaultDate={moment().toDate()}
                    defaultView='month'
                    events={eventos}
                    localizer={localizer}
                    messages={messagesPtBr}
                    onSelectEvent={handleEventClick}
                    eventPropGetter={eventStyle}
                    components={{
                        toolbar: CustomTollbar,
                    }}
                    className='calendar'
                />
            </div>

            {eventoSelecionado && (
                <EventModal evento={eventoSelecionado} onClose={handleEventClose} />
            )}
        </div>
    );
}

export default Calendario;
