import {tradingClubs} from './marketClubs';
import type { Club, GameSave } from './types';

const DAY = 86_400_000;
const roundM = (value: number) => Math.round(value * 100) / 100;
const dayTime = (iso: string) => Date.parse(iso.slice(0, 10) + 'T00:00:00Z');
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

function monthBoundary(date: string, offset: number) {
  const d = new Date(dayTime(date));
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + offset);
  return isoDay(d.getTime());
}

export type Payroll = { through: string; accrued: Record<string, number> };

export function payrollRates(clubs: Club[]) {
  const weekly = new Map(clubs.map(c => [c.id, 0]));
  for (const club of clubs) {
    for (const p of club.players) {
      const own = Math.max(0, p.wageWeekly) / 1000;
      const loan = p.loan;
      const parent = loan && weekly.get(loan.ownerId);
      const share = loan ? loan.share : 1;
      weekly.set(club.id, weekly.get(club.id)! + own * share);
      if (loan && parent !== undefined) weekly.set(loan.ownerId, parent + loan.originalWage / 1000 * (1 - share));
    }
  }
  return weekly;
}

export function settlePayroll(save: GameSave, date = save.currentDateIso) {
  const state = save.payroll ??= { through: save.currentDateIso.slice(0, 10), accrued: {} };
  const end = date.slice(0, 10);
  if (!Number.isFinite(dayTime(end)) || state.through >= end) return;
  const rates = payrollRates(tradingClubs(save));
  while (state.through < end) {
    const start = monthBoundary(state.through, 0);
    const next = monthBoundary(state.through, 1);
    const limit = next < end ? next : end;
    const days = (dayTime(limit) - dayTime(state.through)) / DAY;
    const monthDays = (dayTime(next) - dayTime(start)) / DAY;
    for (const club of save.clubs) {
      state.accrued[club.id] = (state.accrued[club.id] ?? 0) + (rates.get(club.id) ?? 0) * (52 / 12) * days / monthDays;
    }
    state.through = limit;
    if (limit !== next) continue;
    const closing = isoDay(dayTime(next) - DAY);
    for (const club of save.clubs) {
      const amount = roundM(state.accrued[club.id] ?? 0);
      if (amount <= 0) continue;
      club.budgetMillions = roundM(club.budgetMillions - amount);
      if (club.id === save.userClubId) save.financeHistory.unshift({
        id: `payroll-${club.id}-${start.slice(0, 7)}`,
        dateIso: closing,
        round: save.currentRound,
        label: 'Folha salarial mensal',
        amountM: -amount,
        category: 'salarios',
      });
    }
    state.accrued = {};
  }
}

export function payrollForecast(save: GameSave, club: Club) {
  const date = save.currentDateIso.slice(0, 10);
  const through = save.payroll?.through ?? date;
  const start = monthBoundary(through, 0), next = monthBoundary(through, 1);
  const fullMonth = (payrollRates(tradingClubs(save)).get(club.id) ?? 0) * 52 / 12;
  const monthDays = (dayTime(next) - dayTime(start)) / DAY;
  const accrued = save.payroll?.accrued[club.id] ?? 0;
  const bill = roundM(accrued + fullMonth * (dayTime(next) - dayTime(through)) / DAY / monthDays);
  return { accrued: roundM(accrued), bill, closing: isoDay(dayTime(next) - DAY), monthly: roundM(fullMonth) };
}
