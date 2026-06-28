import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { servicesApi } from '../../../api/services';
import {
  useCreateService,
  useUpdateService,
  useDeleteService,
} from '../hooks/useServiceMutations';
import { Input } from '../../../components/ui/Input/Input';
import { Button } from '../../../components/ui/Button/Button';
import { Spinner } from '../../../components/ui/Spinner/Spinner';
import type { ServiceResponse } from '../../../types/service';
import styles from './ServicesSettingsPage.module.css';

export function ServicesSettingsPage() {
  const { data: services = [], isLoading, error } = useQuery({
    queryKey: ['services'],
    queryFn: () => servicesApi.list(),
  });

  const createService = useCreateService();
  const updateService = useUpdateService('');
  const deleteService = useDeleteService();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceResponse | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(30);
  const [price, setPrice] = useState(0);
  const [formError, setFormError] = useState('');

  const openCreateModal = () => {
    setEditingService(null);
    setName('');
    setDescription('');
    setDuration(30);
    setPrice(0);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (service: ServiceResponse) => {
    setEditingService(service);
    setName(service.name);
    setDescription(service.description || '');
    setDuration(service.duration);
    setPrice(service.price);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim()) {
      setFormError('El nombre del servicio es requerido');
      return;
    }
    if (duration <= 0) {
      setFormError('La duración debe ser mayor a 0 minutos');
      return;
    }
    if (price < 0) {
      setFormError('El precio no puede ser negativo');
      return;
    }

    try {
      if (editingService) {
        // Edit service update call
        await servicesApi.update(editingService.id, {
          name,
          description: description || undefined,
          duration,
          price,
        });
        // Invalidate queries manually since useUpdateService logic expects query invalidation
        updateService.reset();
      } else {
        // Create service
        await createService.mutateAsync({
          name,
          description: description || undefined,
          duration,
          price,
          currency: 'ARS',
        });
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err.response?.data?.detail?.message || 'Error al guardar el servicio');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('¿Estás seguro de que deseas eliminar este servicio?')) {
      try {
        await deleteService.mutateAsync(id);
      } catch (err) {
        console.error('Error deleting service', err);
      }
    }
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
          <h1 className={styles.title}>Servicios</h1>
          <p className={styles.subtitle}>Define las prestaciones, duraciones y precios de tu negocio</p>
        </div>
        <Button onClick={openCreateModal}>+ Nuevo Servicio</Button>
      </header>

      {error ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyStateIcon}>⚠️</span>
          <p className={styles.emptyStateText}>Error al cargar los servicios.</p>
        </div>
      ) : services.length === 0 ? (
        <div className={styles.emptyState}>
          <span className={styles.emptyStateIcon}>💼</span>
          <p className={styles.emptyStateText}>No tienes servicios configurados aún.</p>
          <Button style={{ marginTop: 'var(--space-4)' }} onClick={openCreateModal}>
            Crea tu primer servicio
          </Button>
        </div>
      ) : (
        <div className={styles.grid}>
          {services.map((service) => (
            <div key={service.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.serviceName}>{service.name}</h3>
                <span className={styles.servicePrice}>
                  ${service.price.toLocaleString()} {service.currency}
                </span>
              </div>
              <span className={styles.serviceDuration}>⏰ {service.duration} mins</span>
              <p className={styles.serviceDesc}>
                {service.description || 'Sin descripción disponible.'}
              </p>
              <div className={styles.cardActions}>
                <button className={styles.editButton} onClick={() => openEditModal(service)}>
                  Editar
                </button>
                <button className={styles.deleteButton} onClick={() => handleDelete(service.id)}>
                  Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Form Modal */}
      {isModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent}>
            <div className={styles.modalHeader}>
              <h2 className={styles.modalTitle}>
                {editingService ? 'Editar Servicio' : 'Nuevo Servicio'}
              </h2>
              <button className={styles.closeButton} onClick={() => setIsModalOpen(false)}>
                ×
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className={styles.modalBody}>
                {formError && <p className={styles.errorText}>{formError}</p>}
                <Input
                  label="Nombre del servicio"
                  placeholder="Ej: Consulta general"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                <Input
                  label="Descripción"
                  placeholder="Detalles sobre el servicio"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <div style={{ display: 'flex', gap: 'var(--space-4)' }}>
                  <div style={{ flex: 1 }}>
                    <Input
                      label="Duración (minutos)"
                      type="number"
                      value={duration}
                      onChange={(e) => setDuration(parseInt(e.target.value, 10))}
                      required
                    />
                  </div>
                  <div style={{ flex: 1 }}>
                    <Input
                      label="Precio ($)"
                      type="number"
                      value={price}
                      onChange={(e) => setPrice(parseFloat(e.target.value))}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className={styles.modalFooter}>
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  loading={createService.isPending || updateService.isPending}
                >
                  Guardar
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
