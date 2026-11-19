import type { Booking, BookingService, BookingSettings, StaffMember } from './types';

/** Booking times are site-local wall-clock strings "YYYY-MM-DDTHH:mm" (the business's own timezone). */
const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const pad = (n: number) => String(n).padStart(2, '0');
const fmt = (date: string, min: number) => `${date}T${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
export const localNow = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
export const addDays = (date: string, n: number) => { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const dayOfWeek = (date: string) => new Date(date + 'T12:00:00').getDay();
export const addMinutes = (dt: string, min: number) => { const [d, t] = dt.split('T'); const total = toMin(t) + min; const days = Math.floor(total / 1440); return fmt(addDays(d, days), ((total % 1440) + 1440) % 1440); };

export interface Slot { start: string; end: string; staffId?: string; staffName?: string; remaining: number }

const overlaps = (aS: string, aE: string, bS: string, bE: string) => aS < bE && bS < aE;
const active = (b: Booking) => b.status !== 'cancelled' && b.status !== 'no_show';

/** All bookable slots for a service on one date. */
export function computeSlots(cfg: BookingSettings, service: BookingService, date: string, bookings: Booking[], now = localNow()): Slot[] {
  if (!service.active) return [];
  const earliest = addMinutes(now, cfg.leadTimeHours * 60);
  const lastDate = addDays(now.slice(0, 10), cfg.daysAhead);
  if (date > lastDate || date < now.slice(0, 10)) return [];
  const dow = dayOfWeek(date);
  const mine = bookings.filter((b) => b.serviceId === service.id && active(b));

  if (service.kind === 'class') {
    return service.schedule.filter((s) => s.day === dow).map((s) => {
      const start = `${date}T${s.time}`;
      const end = addMinutes(start, service.duration);
      const taken = mine.filter((b) => b.start === start).reduce((n, b) => n + b.seats, 0);
      return { start, end, remaining: service.capacity - taken };
    }).filter((s) => s.start >= earliest && s.remaining > 0);
  }

  if (service.kind === 'room') {
    // Night-based: one "slot" per check-in date; remaining = units free tonight.
    const night = `${date}T14:00`;
    const taken = mine.filter((b) => b.start.slice(0, 10) <= date && b.end.slice(0, 10) > date).reduce((n, b) => n + b.seats, 0);
    const remaining = service.capacity - taken;
    return remaining > 0 && date >= now.slice(0, 10) ? [{ start: night, end: `${addDays(date, 1)}T10:00`, remaining }] : [];
  }

  const staff: (StaffMember | undefined)[] = service.staffIds.length ? cfg.staff.filter((s) => service.staffIds.includes(s.id)) : [undefined];
  const out: Slot[] = [];
  for (const st of staff) {
    const hours = st ? st.hours[dow] : cfg.hours[dow];
    if (!hours) continue;
    const open = toMin(hours[0]), close = toMin(hours[1]);
    for (let m = open; m + service.duration <= close; m += cfg.slotStep) {
      const start = fmt(date, m);
      const end = fmt(date, m + service.duration);
      if (start < earliest) continue;
      const busyEnd = addMinutes(end, service.bufferMinutes);
      const clash = bookings.filter((b) => active(b) && (st ? b.staffId === st.id : b.serviceId === service.id) && overlaps(start, busyEnd, b.start, addMinutes(b.end, service.bufferMinutes)));
      const seatsTaken = clash.reduce((n, b) => n + b.seats, 0);
      const cap = service.kind === 'table' ? service.capacity : 1;
      if (seatsTaken >= cap) continue;
      out.push({ start, end, staffId: st?.id, staffName: st?.name, remaining: cap - seatsTaken });
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

/** For rooms: are all nights from checkIn to checkOut available for `units`? */
export function roomAvailable(service: BookingService, checkIn: string, checkOut: string, units: number, bookings: Booking[]) {
  if (checkOut <= checkIn) return false;
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) {
    const taken = bookings.filter((b) => b.serviceId === service.id && active(b) && b.start.slice(0, 10) <= d && b.end.slice(0, 10) > d).reduce((n, b) => n + b.seats, 0);
    if (taken + units > service.capacity) return false;
  }
  return true;
}

export const nights = (checkIn: string, checkOut: string) => Math.round((new Date(checkOut + 'T12:00').getTime() - new Date(checkIn + 'T12:00').getTime()) / 864e5);
export const prettyTime = (dt: string) => new Date(dt).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
