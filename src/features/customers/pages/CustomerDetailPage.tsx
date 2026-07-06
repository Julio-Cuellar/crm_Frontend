import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { customersApi } from '../../../api/customers';
import { ticketsApi } from '../../../api/tickets';
import { useUpdateCustomer, useUpdateCustomerPipeline } from '../hooks/useCustomerMutations';
import { useCreateTicket, useUpdateTicket } from '../hooks/useTicketMutations';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import { PIPELINE_STAGE_OPTIONS } from '../../../utils/pipelineStage';
import type { LeadStatus, PipelineStage } from '../../../types/customer';
import type { TicketResponse, TicketCategory, TicketStatus, TicketPriority } from '../../../types/ticket';
import styles from './CustomerDetailPage.module.css';

export function CustomerDetailPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'basic' | 'tickets'>('basic');

  // Customer Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [leadStatus, setLeadStatus] = useState<LeadStatus>('NEW');
  const [pipelineStage, setPipelineStage] = useState<PipelineStage>('NEW');
  const [pipelineFlashKey, setPipelineFlashKey] = useState(0);
  const [isActive, setIsActive] = useState(true);
  const [customerSuccess, setCustomerSuccess] = useState(false);
  const [customerError, setCustomerError] = useState('');

  // Ticket Modal States
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [isEditTicketModalOpen, setIsEditTicketModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<TicketResponse | null>(null);

  // New Ticket Form
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketCategory, setTicketCategory] = useState<TicketCategory>('INQUIRY');
  const [ticketPriority, setTicketPriority] = useState<TicketPriority>('MEDIUM');
  const [ticketError, setTicketError] = useState('');

  // Edit Ticket Form
  const [editStatus, setEditStatus] = useState<TicketStatus>('OPEN');
  const [editPriority, setEditPriority] = useState<TicketPriority>('MEDIUM');
  const [editError, setEditError] = useState('');
  const hasLoadedPipelineRef = useRef(false);
  const previousPipelineStageRef = useRef<PipelineStage>('NEW');

  // Fetch customer details
  const { data: customer, isLoading: isLoadingCustomer, error: customerFetchError } = useQuery({
    queryKey: ['customer', customerId],
    queryFn: () => customersApi.get(customerId!),
    enabled: !!customerId,
  });

  // Fetch customer tickets
  const { data: tickets = [], isLoading: isLoadingTickets } = useQuery({
    queryKey: ['tickets', customerId],
    queryFn: () => ticketsApi.listByCustomer(customerId!),
    enabled: !!customerId,
  });

  const updateCustomer = useUpdateCustomer(customerId || '');
  const updatePipeline = useUpdateCustomerPipeline();
  const createTicket = useCreateTicket(customerId || '');
  const updateTicket = useUpdateTicket(customerId || '');

  // Populate form fields once loaded
  useEffect(() => {
    if (customer) {
      setName(customer.name || '');
      setEmail(customer.email || '');
      setLeadStatus(customer.leadStatus);
      if (!hasLoadedPipelineRef.current) {
        previousPipelineStageRef.current = customer.pipelineStage;
        hasLoadedPipelineRef.current = true;
      } else if (previousPipelineStageRef.current !== customer.pipelineStage) {
        previousPipelineStageRef.current = customer.pipelineStage;
        setPipelineFlashKey((current) => current + 1);
      }
      setPipelineStage(customer.pipelineStage);
      setIsActive(customer.isActive);
    }
  }, [customer]);

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError('');
    setCustomerSuccess(false);

    try {
      await updateCustomer.mutateAsync({
        name: name || undefined,
        email: email || undefined,
        leadStatus,
        isActive,
      });
      setCustomerSuccess(true);
    } catch (err: any) {
      setCustomerError(err.response?.data?.detail?.message || 'Error al guardar los cambios');
    }
  };

  const handlePipelineStageChange = (nextStage: PipelineStage) => {
    if (!customerId || !customer) return;
    if (pipelineStage !== nextStage) {
      previousPipelineStageRef.current = nextStage;
      setPipelineFlashKey((current) => current + 1);
    }
    setPipelineStage(nextStage);
    updatePipeline.mutate({ customerId, pipelineStage: nextStage, dealValue: customer.dealValue });
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketError('');

    if (!ticketTitle.trim()) {
      setTicketError('El asunto del ticket es requerido');
      return;
    }

    try {
      await createTicket.mutateAsync({
        customerId: customerId!,
        title: ticketTitle.trim(),
        description: ticketDesc.trim() || undefined,
        category: ticketCategory,
        priority: ticketPriority,
      });

      // Clear & close
      setTicketTitle('');
      setTicketDesc('');
      setTicketCategory('INQUIRY');
      setTicketPriority('MEDIUM');
      setIsTicketModalOpen(false);
    } catch (err: any) {
      setTicketError(err.response?.data?.detail?.message || 'Error al crear el ticket');
    }
  };

  const handleUpdateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');

    if (!selectedTicket) return;

    try {
      await updateTicket.mutateAsync({
        ticketId: selectedTicket.id,
        data: {
          status: editStatus,
          priority: editPriority,
        },
      });
      setIsEditTicketModalOpen(false);
    } catch (err: any) {
      setEditError(err.response?.data?.detail?.message || 'Error al actualizar el ticket');
    }
  };

  const openEditTicketModal = (ticket: TicketResponse) => {
    setSelectedTicket(ticket);
    setEditStatus(ticket.status);
    setEditPriority(ticket.priority);
    setEditError('');
    setIsEditTicketModalOpen(true);
  };

  if (isLoadingCustomer) {
    return (
      <div className={styles.container} style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  if (customerFetchError || !customer) {
    return (
      <div className={styles.container}>
        <button className={styles.backButton} onClick={() => navigate('/app/customers')}>
          ← Volver a clientes
        </button>
        <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--color-error)' }}>
          ⚠️ Cliente no encontrado o error en la base de datos.
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button className={styles.backButton} onClick={() => navigate('/app/customers')}>
          ← Volver
        </button>
        <h1 className={styles.title}>Ficha del Cliente</h1>
      </header>

      <div className={styles.layoutGrid}>
        {/* Columna Izquierda: Datos Básicos del Cliente */}
        <div className={styles.card}>
          <h2 className={styles.sectionTitle}>Datos de {customer.phone}</h2>

          <form onSubmit={handleSaveCustomer} className={styles.fields}>
            <Input
              label="Nombre Completo"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Sofía Altieri"
            />
            <Input
              label="Correo Electrónico"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Ej: sofia@gmail.com"
              type="email"
            />

            <div className={styles.selectWrapper}>
              <label className={styles.label}>Estado del Lead</label>
              <select
                className={styles.select}
                value={leadStatus}
                onChange={(e) => setLeadStatus(e.target.value as LeadStatus)}
              >
                <option value="NEW">Nuevo (Lead)</option>
                <option value="ACTIVE">Activo</option>
                <option value="INACTIVE">Inactivo</option>
                <option value="BLOCKED">Bloqueado</option>
              </select>
            </div>

            <div className={styles.selectWrapper}>
              <label className={styles.label}>Etapa del pipeline</label>
              <div
                key={pipelineFlashKey}
                className={[
                  styles.pipelineControl,
                  pipelineFlashKey > 0 ? styles.pipelineControlFlash : '',
                ].join(' ')}
              >
                <span
                  className={[
                    styles.pipelineDot,
                    styles[`pipeline${pipelineStage}`],
                  ].join(' ')}
                />
                <select
                  className={styles.select}
                  value={pipelineStage}
                  onChange={(e) => handlePipelineStageChange(e.target.value as PipelineStage)}
                >
                  {PIPELINE_STAGE_OPTIONS.map((stage) => (
                    <option key={stage.value} value={stage.value}>
                      {stage.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.checkboxWrapper}>
              <input
                type="checkbox"
                id="isActive"
                className={styles.checkbox}
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <label htmlFor="isActive" className={styles.checkboxLabel}>
                Cliente activo en el sistema
              </label>
            </div>

            {customerError && <p className={styles.errorText}>{customerError}</p>}
            {customerSuccess && (
              <p className={styles.successText}>Los datos del cliente se guardaron correctamente.</p>
            )}

            <div className={styles.actions}>
              <Button type="submit" loading={updateCustomer.isPending}>
                Guardar Cambios
              </Button>
            </div>
          </form>
        </div>

        {/* Columna Derecha: Paneles de Historial y Tickets */}
        <div className={styles.card}>
          <nav className={styles.tabsContainer}>
            <button
              className={[styles.tab, activeTab === 'basic' ? styles.tabActive : ''].join(' ')}
              onClick={() => setActiveTab('basic')}
            >
              Notas de Contacto
            </button>
            <button
              className={[styles.tab, activeTab === 'tickets' ? styles.tabActive : ''].join(' ')}
              onClick={() => setActiveTab('tickets')}
            >
              Tickets de Soporte ({tickets.length})
            </button>
          </nav>

          {/* Contenido según Tab Activo */}
          {activeTab === 'basic' && (
            <div className={styles.tabContent}>
              <h3 className={styles.tabTitle}>Notas sobre el cliente</h3>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
                Esta es la sección de notas rápidas del cliente. Pronto podrás agregar anotaciones detalladas aquí para registrar llamadas y seguimientos.
              </p>
            </div>
          )}

          {activeTab === 'tickets' && (
            <div className={styles.tabContent}>
              <div className={styles.tabHeader}>
                <h3 className={styles.tabTitle}>Historial de Soporte</h3>
                <Button size="sm" onClick={() => setIsTicketModalOpen(true)}>
                  + Nuevo Ticket
                </Button>
              </div>

              {isLoadingTickets ? (
                <div style={{ display: 'flex', padding: '2rem', justifyContent: 'center' }}>
                  <Spinner size="md" />
                </div>
              ) : tickets.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className={styles.emptyStateIcon}>🎫</span>
                  <p className={styles.emptyStateText}>Este cliente no registra ningún ticket de soporte.</p>
                </div>
              ) : (
                <div className={styles.ticketList}>
                  {tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className={styles.ticketCard}
                      onClick={() => openEditTicketModal(ticket)}
                    >
                      <div className={styles.ticketHeader}>
                        <h4 className={styles.ticketTitle}>{ticket.title}</h4>
                        <div className={styles.badgesWrapper}>
                          <span className={[styles.badge, styles[`status${ticket.status}`]].join(' ')}>
                            {ticket.status === 'OPEN' && 'Abierto'}
                            {ticket.status === 'IN_PROGRESS' && 'En proceso'}
                            {ticket.status === 'RESOLVED' && 'Resuelto'}
                            {ticket.status === 'CLOSED' && 'Cerrado'}
                          </span>
                          <span className={[styles.badge, styles[`priority${ticket.priority}`]].join(' ')}>
                            {ticket.priority}
                          </span>
                        </div>
                      </div>
                      <p className={styles.ticketDesc}>
                        {ticket.description || 'Sin detalles.'}
                      </p>
                      <div className={styles.ticketFooter}>
                        <span>Categoría: {ticket.category}</span>
                        <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal: Crear Ticket */}
      {isTicketModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Abrir Ticket de Soporte</h2>
              <button className={styles.closeButton} onClick={() => setIsTicketModalOpen(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleCreateTicket}>
              <div className={styles.modalBody}>
                {ticketError && <p className={styles.errorText}>{ticketError}</p>}
                <Input
                  label="Asunto / Título del Ticket"
                  placeholder="Ej: Problemas con el pago del servicio"
                  value={ticketTitle}
                  onChange={(e) => setTicketTitle(e.target.value)}
                  required
                />
                <Input
                  label="Detalles del Problema"
                  placeholder="Describe la solicitud o reclamo del cliente..."
                  value={ticketDesc}
                  onChange={(e) => setTicketDesc(e.target.value)}
                />
                <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                  <div style={{ flex: 1 }} className={styles.selectWrapper}>
                    <label className={styles.label}>Categoría</label>
                    <select
                      className={styles.select}
                      value={ticketCategory}
                      onChange={(e) => setTicketCategory(e.target.value as TicketCategory)}
                    >
                      <option value="INQUIRY">Consulta</option>
                      <option value="TECHNICAL">Técnico</option>
                      <option value="BILLING">Facturación</option>
                      <option value="COMPLAINT">Reclamo</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }} className={styles.selectWrapper}>
                    <label className={styles.label}>Prioridad</label>
                    <select
                      className={styles.select}
                      value={ticketPriority}
                      onChange={(e) => setTicketPriority(e.target.value as TicketPriority)}
                    >
                      <option value="LOW">Baja</option>
                      <option value="MEDIUM">Media</option>
                      <option value="HIGH">Alta</option>
                      <option value="CRITICAL">Crítica</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <Button type="button" variant="secondary" onClick={() => setIsTicketModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={createTicket.isPending}>
                  Abrir Ticket
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Editar Ticket */}
      {isEditTicketModalOpen && selectedTicket && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Gestionar Ticket #{selectedTicket.id.substring(0, 8)}</h2>
              <button className={styles.closeButton} onClick={() => setIsEditTicketModalOpen(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleUpdateTicket}>
              <div className={styles.modalBody}>
                {editError && <p className={styles.errorText}>{editError}</p>}
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  <strong>Asunto:</strong>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    {selectedTicket.title}
                  </p>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  <strong>Detalles:</strong>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    {selectedTicket.description || 'Sin descripción adicional.'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                  <div style={{ flex: 1 }} className={styles.selectWrapper}>
                    <label className={styles.label}>Estado</label>
                    <select
                      className={styles.select}
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as TicketStatus)}
                    >
                      <option value="OPEN">Abierto</option>
                      <option value="IN_PROGRESS">En proceso</option>
                      <option value="RESOLVED">Resuelto</option>
                      <option value="CLOSED">Cerrado</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }} className={styles.selectWrapper}>
                    <label className={styles.label}>Prioridad</label>
                    <select
                      className={styles.select}
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as TicketPriority)}
                    >
                      <option value="LOW">Baja</option>
                      <option value="MEDIUM">Media</option>
                      <option value="HIGH">Alta</option>
                      <option value="CRITICAL">Crítica</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <Button type="button" variant="secondary" onClick={() => setIsEditTicketModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={updateTicket.isPending}>
                  Guardar Cambios
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
