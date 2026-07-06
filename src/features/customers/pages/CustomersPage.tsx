import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { customersApi } from '../../../api/customers';
import { useCreateCustomer, useDeleteCustomer, useUpdateCustomerPipeline } from '../hooks/useCustomerMutations';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import { PIPELINE_STAGE_OPTIONS } from '../../../utils/pipelineStage';
import type { LeadStatus, PipelineStage } from '../../../types/customer';
import styles from './CustomersPage.module.css';

interface PipelineStageCellProps {
  customerId: string;
  customerLabel: string;
  dealValue: number | null;
  pipelineStage: PipelineStage;
  onChange: (customerId: string, pipelineStage: PipelineStage, dealValue: number | null) => void;
}

function PipelineStageCell({
  customerId,
  customerLabel,
  dealValue,
  pipelineStage,
  onChange,
}: PipelineStageCellProps) {
  const previousStageRef = useRef(pipelineStage);
  const [flashKey, setFlashKey] = useState(0);

  useEffect(() => {
    if (previousStageRef.current !== pipelineStage) {
      previousStageRef.current = pipelineStage;
      setFlashKey((current) => current + 1);
    }
  }, [pipelineStage]);

  return (
    <div
      key={flashKey}
      className={[
        styles.pipelineControl,
        flashKey > 0 ? styles.pipelineControlFlash : '',
      ].join(' ')}
    >
      <span
        className={[
          styles.pipelineDot,
          styles[`pipeline${pipelineStage}`],
        ].join(' ')}
      />
      <select
        className={styles.pipelineSelect}
        value={pipelineStage}
        aria-label={`Etapa del pipeline de ${customerLabel}`}
        onChange={(e) => onChange(customerId, e.target.value as PipelineStage, dealValue)}
      >
        {PIPELINE_STAGE_OPTIONS.map((stage) => (
          <option key={stage.value} value={stage.value}>
            {stage.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CustomersPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states for new customer
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [leadStatus, setLeadStatus] = useState<LeadStatus>('NEW');
  const [formError, setFormError] = useState('');

  // Fetch customers
  const { data: customers = [], isLoading, error } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersApi.list(),
  });

  const createCustomer = useCreateCustomer();
  const deleteCustomer = useDeleteCustomer();
  const updatePipeline = useUpdateCustomerPipeline();

  // Filter customers
  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch =
      (customer.name?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false) ||
      customer.phone.includes(searchTerm) ||
      (customer.email?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false);

    const matchesStatus = statusFilter === 'ALL' || customer.leadStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!phone) {
      setFormError('El teléfono es requerido');
      return;
    }

    try {
      await createCustomer.mutateAsync({
        phone,
        name: name || undefined,
        email: email || undefined,
        leadStatus,
      });

      // Clear form & close modal
      setPhone('');
      setName('');
      setEmail('');
      setLeadStatus('NEW');
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err.response?.data?.detail?.message || 'Error al crear el cliente');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este cliente?')) {
      try {
        await deleteCustomer.mutateAsync(id);
      } catch (err) {
        console.error('Error deleting customer', err);
      }
    }
  };

  const handlePipelineStageChange = (customerId: string, pipelineStage: PipelineStage, dealValue: number | null) => {
    updatePipeline.mutate({ customerId, pipelineStage, dealValue });
  };

  if (isLoading) {
    return (
      <div className={styles.container} style={{ justifyContent: 'center', alignItems: 'center' }}>
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.titleSection}>
          <h1 className={styles.title}>Clientes y Leads</h1>
          <p className={styles.subtitle}>Gestiona tus prospectos y sus estados de conversación</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>+ Nuevo Cliente</Button>
      </header>

      {error ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyStateIcon}>⚠️</span>
          <p className={styles.emptyStateText}>Error al cargar los clientes.</p>
        </div>
      ) : (
        <>
          {/* Controls: Search and filter */}
          <div className={styles.controls}>
            <div className={styles.searchWrapper}>
              <Input
                placeholder="Buscar por nombre, teléfono o email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                type="text"
              />
            </div>
            <select
              className={styles.filterSelect}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Todos los estados</option>
              <option value="NEW">Nuevo</option>
              <option value="ACTIVE">Activo</option>
              <option value="INACTIVE">Inactivo</option>
              <option value="BLOCKED">Bloqueado</option>
            </select>
          </div>

          {/* Table */}
          {filteredCustomers.length === 0 ? (
            <div className={styles.emptyState}>
              <span className={styles.emptyStateIcon}>👥</span>
              <p className={styles.emptyStateText}>
                No se encontraron clientes que coincidan con la búsqueda.
              </p>
            </div>
          ) : (
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.th}>Nombre</th>
                    <th className={styles.th}>Teléfono</th>
                    <th className={styles.th}>Email</th>
                    <th className={styles.th}>Estado</th>
                    <th className={styles.th}>Canal</th>
                    <th className={styles.th}>Pipeline</th>
                    <th className={styles.th} style={{ textAlign: 'right' }}>
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => {
                    // Simular detección de canal basado en datos de prueba
                    const isWhatsApp = customer.phone.length > 5; // Simulación simple
                    return (
                      <tr key={customer.id} className={styles.tr}>
                        <td className={styles.td} style={{ fontWeight: 500 }}>
                          {customer.name || 'Sin Nombre'}
                        </td>
                        <td className={styles.td}>{customer.phone}</td>
                        <td className={styles.td}>{customer.email || '-'}</td>
                        <td className={styles.td}>
                          <span
                            className={[
                              styles.badge,
                              styles[`status${customer.leadStatus}`],
                            ].join(' ')}
                          >
                            {customer.leadStatus === 'NEW' && 'Nuevo'}
                            {customer.leadStatus === 'CONTACTED' && 'En Conversación'}
                            {customer.leadStatus === 'APPOINTMENT_SCHEDULED' && 'Cita Agendada'}
                            {customer.leadStatus === 'APPOINTMENT_CONFIRMED' && 'Cita Confirmada'}
                            {customer.leadStatus === 'RECURRING_CLIENT' && 'Recurrente'}
                            {customer.leadStatus === 'INACTIVE' && 'Inactivo'}
                            {customer.leadStatus === 'BLOCKED' && 'Bloqueado'}
                          </span>
                        </td>
                        <td className={styles.td}>{isWhatsApp ? '🟢 WhatsApp' : '🌸 Instagram'}</td>
                        <td className={styles.td}>
                          <PipelineStageCell
                            customerId={customer.id}
                            customerLabel={customer.name || customer.phone}
                            dealValue={customer.dealValue}
                            pipelineStage={customer.pipelineStage}
                            onChange={handlePipelineStageChange}
                          />
                        </td>
                        <td className={styles.td} style={{ textAlign: 'right' }}>
                          <button
                            className={styles.actionButton}
                            onClick={() => navigate(`/app/customers/${customer.id}`)}
                          >
                            Ver Detalle
                          </button>
                          <button
                            className={styles.deleteButton}
                            onClick={() => handleDelete(customer.id)}
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Create Modal */}
      {isModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>Agregar Nuevo Cliente</h2>
              <button className={styles.closeButton} onClick={() => setIsModalOpen(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className={styles.modalBody}>
                {formError && <p className={styles.errorText}>{formError}</p>}
                <Input
                  label="Teléfono"
                  placeholder="Ej: +5491122334455"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
                <Input
                  label="Nombre completo"
                  placeholder="Ej: Juan Pérez"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Input
                  label="Correo electrónico"
                  placeholder="Ej: juan@gmail.com"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                  <label
                    style={{
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 500,
                      color: 'var(--color-text-secondary)',
                    }}
                  >
                    Estado inicial
                  </label>
                  <select
                    className={styles.filterSelect}
                    style={{ width: '100%' }}
                    value={leadStatus}
                    onChange={(e) => setLeadStatus(e.target.value as LeadStatus)}
                  >
                    <option value="NEW">Nuevo (Lead)</option>
                    <option value="ACTIVE">Activo</option>
                    <option value="INACTIVE">Inactivo</option>
                    <option value="BLOCKED">Bloqueado</option>
                  </select>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" loading={createCustomer.isPending}>
                  Crear Cliente
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
