import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { appointmentsApi } from '../../../api/appointments';
import { customersApi } from '../../../api/customers';
import { servicesApi } from '../../../api/services';
import type { AppointmentStatus, AppointmentResponse } from '../../../types/appointment';
import styles from './AgendaPage.module.css';

const CALENDAR_START_HOUR = 8;
const CALENDAR_END_HOUR = 20;
const ROW_HEIGHT = 60; // px

const STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  COMPLETED: 'Completado',
  CANCELLED: 'Cancelado',
  NO_SHOW: 'No Asistió',
};

export function AgendaPage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  // Estado de los Modales
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentResponse | null>(null);

  // Campos para crear/editar
  const [customerId, setCustomerId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptStartTime, setApptStartTime] = useState('');
  const [apptEndTime, setApptEndTime] = useState('');
  const [apptStatus, setApptStatus] = useState<AppointmentStatus>('PENDING');
  const [apptNotes, setApptNotes] = useState('');

  // 1. Calcular rango de fechas visible según la vista actual
  const range = useMemo(() => {
    if (view === 'month') {
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);

      let startOffset = firstDay.getDay() - 1; // Lunes = 1
      if (startOffset < 0) startOffset = 6; // Domingo

      const start = new Date(firstDay);
      start.setDate(start.getDate() - startOffset);
      start.setHours(0, 0, 0, 0);

      let endOffset = 7 - lastDay.getDay();
      if (endOffset === 7) endOffset = 0;

      const end = new Date(lastDay);
      end.setDate(end.getDate() + endOffset);
      end.setHours(23, 59, 59, 999);

      const days: Date[] = [];
      const curr = new Date(start);
      while (curr <= end) {
        days.push(new Date(curr));
        curr.setDate(curr.getDate() + 1);
      }

      return { start, end, days };
    } else if (view === 'week') {
      const currentDay = currentDate.getDay();
      const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;

      const start = new Date(currentDate);
      start.setDate(start.getDate() + distanceToMonday);
      start.setHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      end.setHours(23, 59, 59, 999);

      const days: Date[] = [];
      const curr = new Date(start);
      for (let i = 0; i < 7; i++) {
        days.push(new Date(curr));
        curr.setDate(curr.getDate() + 1);
      }

      return { start, end, days };
    } else {
      // view === 'day'
      const start = new Date(currentDate);
      start.setHours(0, 0, 0, 0);

      const end = new Date(currentDate);
      end.setHours(23, 59, 59, 999);

      return { start, end, days: [new Date(currentDate)] };
    }
  }, [view, currentDate]);

  // 2. Fetch de datos usando TanStack Query
  const { data: appointments = [], isLoading } = useQuery({
    queryKey: ['appointments', view, range.start.toISOString(), range.end.toISOString()],
    queryFn: () => appointmentsApi.list(range.start.toISOString(), range.end.toISOString()),
  });

  const { data: customers = [] } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersApi.list(),
  });

  const { data: services = [] } = useQuery({
    queryKey: ['services'],
    queryFn: () => servicesApi.list(true), // solo activos
  });

  // 3. Mutaciones para el CRUD
  const createMutation = useMutation({
    mutationFn: appointmentsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      setIsCreateOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => appointmentsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      setIsEditOpen(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: appointmentsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      setIsEditOpen(false);
      resetForm();
    },
  });

  // Resetear Formulario
  const resetForm = () => {
    setCustomerId('');
    setServiceId('');
    setApptDate('');
    setApptStartTime('');
    setApptEndTime('');
    setApptStatus('PENDING');
    setApptNotes('');
    setSelectedAppointment(null);
  };

  // Navegación
  const handlePrev = () => {
    const nextDate = new Date(currentDate);
    if (view === 'month') {
      nextDate.setMonth(nextDate.getMonth() - 1);
    } else if (view === 'week') {
      nextDate.setDate(nextDate.getDate() - 7);
    } else {
      nextDate.setDate(nextDate.getDate() - 1);
    }
    setCurrentDate(nextDate);
  };

  const handleNext = () => {
    const nextDate = new Date(currentDate);
    if (view === 'month') {
      nextDate.setMonth(nextDate.getMonth() + 1);
    } else if (view === 'week') {
      nextDate.setDate(nextDate.getDate() + 7);
    } else {
      nextDate.setDate(nextDate.getDate() + 1);
    }
    setCurrentDate(nextDate);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Abrir Modal de Creación
  const openCreateModal = (date?: Date, hour?: number) => {
    resetForm();
    const targetDate = date ? new Date(date) : new Date();
    // Ajustar a timezone local para input type="date"
    const tzOffset = targetDate.getTimezoneOffset() * 60000;
    const formattedDate = new Date(targetDate.getTime() - tzOffset).toISOString().split('T')[0];
    
    setApptDate(formattedDate);

    if (hour !== undefined) {
      const pad = (n: number) => n.toString().padStart(2, '0');
      setApptStartTime(`${pad(hour)}:00`);
      setApptEndTime(`${pad(hour + 1)}:00`);
    } else {
      setApptStartTime('09:00');
      setApptEndTime('10:00');
    }

    if (customers.length > 0) setCustomerId(customers[0].id);
    if (services.length > 0) setServiceId(services[0].id);

    setIsCreateOpen(true);
  };

  // Abrir Modal de Edición
  const openEditModal = (appt: AppointmentResponse) => {
    setSelectedAppointment(appt);
    setCustomerId(appt.customerId);
    setServiceId(appt.serviceId || '');
    setApptDate(appt.startAt.split('T')[0]);
    setApptStartTime(appt.startAt.split('T')[1].substring(0, 5));
    setApptEndTime(appt.endAt.split('T')[1].substring(0, 5));
    setApptStatus(appt.status);
    setApptNotes(appt.notes || '');
    setIsEditOpen(true);
  };

  // Enviar Creación
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) return;

    const startAt = new Date(`${apptDate}T${apptStartTime}:00`).toISOString();
    const endAt = new Date(`${apptDate}T${apptEndTime}:00`).toISOString();

    createMutation.mutate({
      customerId,
      serviceId: serviceId || null,
      startAt,
      endAt,
      status: apptStatus,
      notes: apptNotes,
    });
  };

  // Enviar Edición
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppointment) return;

    const startAt = new Date(`${apptDate}T${apptStartTime}:00`).toISOString();
    const endAt = new Date(`${apptDate}T${apptEndTime}:00`).toISOString();

    updateMutation.mutate({
      id: selectedAppointment.id,
      data: {
        serviceId: serviceId || null,
        startAt,
        endAt,
        status: apptStatus,
        notes: apptNotes,
      },
    });
  };

  // Eliminar
  const handleDelete = () => {
    if (!selectedAppointment) return;
    if (window.confirm('¿Estás seguro de que deseas eliminar esta cita?')) {
      deleteMutation.mutate(selectedAppointment.id);
    }
  };

  // Helper para agrupar citas del mes por día (YYYY-MM-DD)
  const appointmentsByDay = useMemo(() => {
    const map: Record<string, AppointmentResponse[]> = {};
    appointments.forEach((appt) => {
      const dayKey = appt.startAt.split('T')[0];
      if (!map[dayKey]) map[dayKey] = [];
      map[dayKey].push(appt);
    });
    return map;
  }, [appointments]);

  // Horas del calendario
  const hourSlots = useMemo(() => {
    const hours = [];
    for (let i = CALENDAR_START_HOUR; i <= CALENDAR_END_HOUR; i++) {
      hours.push(i);
    }
    return hours;
  }, []);

  // Formato del título
  const titleText = useMemo(() => {
    if (view === 'month') {
      return currentDate.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
    } else if (view === 'week') {
      const startDay = range.days[0].getDate();
      const startMonth = range.days[0].toLocaleString('es-ES', { month: 'short' });
      const endDay = range.days[6].getDate();
      const endMonth = range.days[6].toLocaleString('es-ES', { month: 'short' });
      const year = range.days[6].getFullYear();
      return `${startDay} ${startMonth} - ${endDay} ${endMonth}, ${year}`;
    } else {
      return currentDate.toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }
  }, [view, currentDate, range]);

  return (
    <div className={styles.container}>
      {/* Encabezado */}
      <header className={styles.header}>
        <div className={styles.left}>
          <h1 className={styles.title}>Agenda</h1>
          <span className={styles.dateLabel}>{titleText}</span>
        </div>

        <div className={styles.actions}>
          {/* Navegación de Fecha */}
          <div className={styles.navGroup}>
            <button className={styles.navButton} onClick={handlePrev} title="Anterior">
              &larr;
            </button>
            <button className={styles.todayButton} onClick={handleToday}>
              Hoy
            </button>
            <button className={styles.navButton} onClick={handleNext} title="Siguiente">
              &rarr;
            </button>
          </div>

          {/* Selector de Vistas */}
          <div className={styles.viewTabs}>
            <button
              className={`${styles.tab} ${view === 'month' ? styles.activeTab : ''}`}
              onClick={() => setView('month')}
            >
              Mes
            </button>
            <button
              className={`${styles.tab} ${view === 'week' ? styles.activeTab : ''}`}
              onClick={() => setView('week')}
            >
              Semana
            </button>
            <button
              className={`${styles.tab} ${view === 'day' ? styles.activeTab : ''}`}
              onClick={() => setView('day')}
            >
              Día
            </button>
          </div>

          <button className={styles.createButton} onClick={() => openCreateModal()}>
            + Nueva Cita
          </button>
        </div>
      </header>

      {/* Cuerpo del Calendario */}
      <div className={styles.calendarBody}>
        {isLoading ? (
          <div className={styles.loaderContainer}>
            <div className={styles.spinner} />
            <p>Cargando citas...</p>
          </div>
        ) : view === 'month' ? (
          /* =================== VISTA MES =================== */
          <div className={styles.monthGrid}>
            {/* Cabecera de días de la semana */}
            {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => (
              <div key={d} className={styles.monthWeekdayHeader}>
                {d}
              </div>
            ))}

            {/* Días del mes */}
            {range.days.map((day, idx) => {
              const dayStr = day.toISOString().split('T')[0];
              const isCurrentMonth = day.getMonth() === currentDate.getMonth();
              const isToday = new Date().toDateString() === day.toDateString();
              const dayAppts = appointmentsByDay[dayStr] || [];

              return (
                <div
                  key={idx}
                  className={`${styles.monthDayCell} ${!isCurrentMonth ? styles.otherMonthCell : ''} ${
                    isToday ? styles.todayCell : ''
                  }`}
                  onClick={() => openCreateModal(day)}
                >
                  <span className={styles.monthDayNumber}>{day.getDate()}</span>
                  <div className={styles.monthApptList} onClick={(e) => e.stopPropagation()}>
                    {dayAppts.map((appt) => (
                      <div
                        key={appt.id}
                        className={`${styles.monthApptBadge} ${styles[appt.status]}`}
                        onClick={() => openEditModal(appt)}
                        title={`${appt.customer?.name || 'Cliente'} - ${appt.service?.name || 'Cita'}`}
                      >
                        <span className={styles.apptTimePrefix}>
                          {appt.startAt.split('T')[1].substring(0, 5)}
                        </span>
                        <span className={styles.apptText}>
                          {appt.customer?.name || 'Cliente'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* =================== VISTA SEMANA / DIA =================== */
          <div className={styles.timeGridContainer}>
            {/* Cabecera de columnas */}
            <div className={styles.timeGridHeaderRow}>
              <div className={styles.timeColumnHeader} /> {/* celda vacía de las horas */}
              {range.days.map((day, idx) => (
                <div key={idx} className={styles.dayColumnHeader}>
                  <span className={styles.weekdayName}>
                    {day.toLocaleString('es-ES', { weekday: 'short' })}
                  </span>
                  <span
                    className={`${styles.dayNumberBadge} ${
                      new Date().toDateString() === day.toDateString() ? styles.todayBadgeActive : ''
                    }`}
                  >
                    {day.getDate()}
                  </span>
                </div>
              ))}
            </div>

            {/* Cuerpo del Grid */}
            <div className={styles.timeGridBody}>
              {/* Líneas horarias de fondo */}
              <div className={styles.timeColumn}>
                {hourSlots.map((hour) => (
                  <div key={hour} className={styles.timeLabel} style={{ height: ROW_HEIGHT }}>
                    {hour.toString().padStart(2, '0')}:00
                  </div>
                ))}
              </div>

              {/* Columnas de días con tarjetas absolutas */}
              {range.days.map((day, dIdx) => {
                const dayStr = day.toISOString().split('T')[0];
                const dayAppts = appointmentsByDay[dayStr] || [];

                return (
                  <div key={dIdx} className={styles.dayColumnGrid}>
                    {/* Rejilla de slots para hacer click y crear */}
                    {hourSlots.map((hour) => (
                      <div
                        key={hour}
                        className={styles.hourSlotClickable}
                        style={{ height: ROW_HEIGHT }}
                        onClick={() => openCreateModal(day, hour)}
                      />
                    ))}

                    {/* Tarjetas de citas */}
                    {dayAppts.map((appt) => {
                      const start = new Date(appt.startAt);
                      const end = new Date(appt.endAt);

                      const startHours = start.getHours() + start.getMinutes() / 60;
                      const endHours = end.getHours() + end.getMinutes() / 60;

                      // Ajustar a las horas visibles
                      const clampedStart = Math.max(CALENDAR_START_HOUR, Math.min(CALENDAR_END_HOUR + 1, startHours));
                      const clampedEnd = Math.max(CALENDAR_START_HOUR, Math.min(CALENDAR_END_HOUR + 1, endHours));

                      const top = (clampedStart - CALENDAR_START_HOUR) * ROW_HEIGHT;
                      const height = Math.max(30, (clampedEnd - clampedStart) * ROW_HEIGHT);

                      // Omitir si cae totalmente fuera del rango
                      if (startHours >= CALENDAR_END_HOUR + 1 || endHours <= CALENDAR_START_HOUR) {
                        return null;
                      }

                      return (
                        <div
                          key={appt.id}
                          className={`${styles.timeApptCard} ${styles[appt.status]}`}
                          style={{ top, height }}
                          onClick={() => openEditModal(appt)}
                        >
                          <div className={styles.cardHeader}>
                            <span className={styles.cardTime}>
                              {appt.startAt.split('T')[1].substring(0, 5)} - {appt.endAt.split('T')[1].substring(0, 5)}
                            </span>
                            <span className={`${styles.statusDot} ${styles[`dot_${appt.status}`]}`} />
                          </div>
                          <div className={styles.cardTitle}>{appt.customer?.name || 'Cliente Sin Nombre'}</div>
                          {appt.service && <div className={styles.cardService}>{appt.service.name}</div>}
                          {appt.notes && <div className={styles.cardNotes}>{appt.notes}</div>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* =================== MODAL CREAR =================== */}
      {isCreateOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsCreateOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Nueva Cita</h2>

            <form onSubmit={handleCreateSubmit} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Cliente</label>
                {customers.length === 0 ? (
                  <p className={styles.warnText}>No hay clientes. Primero crea un cliente.</p>
                ) : (
                  <select
                    className={styles.formSelect}
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    required
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name || 'Sin Nombre'} ({c.phone})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Servicio</label>
                <select
                  className={styles.formSelect}
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                >
                  <option value="">-- Sin Servicio --</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.duration} min - ${s.price} {s.currency})
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Fecha</label>
                  <input
                    type="date"
                    className={styles.formInput}
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Hora Inicio</label>
                  <input
                    type="time"
                    className={styles.formInput}
                    value={apptStartTime}
                    onChange={(e) => setApptStartTime(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Hora Fin</label>
                  <input
                    type="time"
                    className={styles.formInput}
                    value={apptEndTime}
                    onChange={(e) => setApptEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Estado Inicial</label>
                <select
                  className={styles.formSelect}
                  value={apptStatus}
                  onChange={(e) => setApptStatus(e.target.value as AppointmentStatus)}
                >
                  {Object.entries(STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Notas / Comentarios</label>
                <textarea
                  className={styles.formTextarea}
                  value={apptNotes}
                  onChange={(e) => setApptNotes(e.target.value)}
                  placeholder="Instrucciones adicionales para la cita..."
                  rows={3}
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => setIsCreateOpen(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={createMutation.isPending || customers.length === 0}
                >
                  {createMutation.isPending ? 'Guardando...' : 'Crear Cita'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================== MODAL EDITAR =================== */}
      {isEditOpen && selectedAppointment && (
        <div className={styles.modalOverlay} onClick={() => setIsEditOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Detalles de Cita</h2>

            <form onSubmit={handleEditSubmit} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Cliente</label>
                <input
                  type="text"
                  className={styles.formInputDisabled}
                  value={selectedAppointment.customer?.name || 'Cliente Sin Nombre'}
                  disabled
                />
                <span className={styles.infoHelper}>
                  Teléfono: {selectedAppointment.customer?.phone}
                </span>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Servicio</label>
                <select
                  className={styles.formSelect}
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                >
                  <option value="">-- Sin Servicio --</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.duration} min - ${s.price} {s.currency})
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Fecha</label>
                  <input
                    type="date"
                    className={styles.formInput}
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Hora Inicio</label>
                  <input
                    type="time"
                    className={styles.formInput}
                    value={apptStartTime}
                    onChange={(e) => setApptStartTime(e.target.value)}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Hora Fin</label>
                  <input
                    type="time"
                    className={styles.formInput}
                    value={apptEndTime}
                    onChange={(e) => setApptEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Estado</label>
                <select
                  className={styles.formSelect}
                  value={apptStatus}
                  onChange={(e) => setApptStatus(e.target.value as AppointmentStatus)}
                >
                  {Object.entries(STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Notas / Comentarios</label>
                <textarea
                  className={styles.formTextarea}
                  value={apptNotes}
                  onChange={(e) => setApptNotes(e.target.value)}
                  placeholder="Detalles de la cita..."
                  rows={3}
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.deleteButton}
                  onClick={handleDelete}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? 'Eliminando...' : 'Eliminar'}
                </button>
                <div className={styles.rightActions}>
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={() => setIsEditOpen(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={updateMutation.isPending}
                  >
                    {updateMutation.isPending ? 'Guardando...' : 'Guardar Cambios'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
