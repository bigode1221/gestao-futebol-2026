import type { Club, GameSave, Player } from './types';
import { availableCash, contractOf, repairTactics, reservedCash, weeklyPayroll, hasRoom } from './transferMarket';
import { payrollForecast } from './payroll';
import { clubMaintenance } from './clubCampus';
import { commerce, fairTicket, GAME_TYPES, leagueRights, memberRevenue, recordMoney, SECTORS, ticketEconomics } from './phase2Finance';
import { ensureClubShirtNumbers } from './shirtNumbers';
import { hashSeed } from './cutscene/scenes';
import { recordRivalryTransfer } from './careerMemory';
import { FACILITY_DEFS, type FacilityDefinition } from './facilities';

const money = (n: number) => Math.round(n * 100) / 100;

export type AIFinancialDirective = 'investir' | 'equilibrar' | 'enxugar_folha' | 'revelar_base';

export interface SellOnClause {
  id: string;
  playerId: string;
  playerName: string;
  originalSellerId: string;
  currentOwnerId: string;
  originalFeeM: number;
  pct: number; // e.g. 20 means 20% of resale profit (resale - originalFeeM)
  createdYear: number;
  expiresYear: number;
  cohortYear?: number;
}

export interface CashFlowForecast {
  cashM: number;
  reservedCashM: number;
  freeCashM: number;
  accruedPayrollM: number;
  nextPayrollBillM: number;
  nextPayrollClosing: string;
  monthlyPayrollM: number;
  monthlyMaintenanceM: number;
  monthlyProjectedRevenueM: number;
  futureSalesReceivableM: number;
  netMonthlyFlowM: number;
  projected3MonthsM: number;
  payrollToRevenuePct: number;
  health: 'Saudável' | 'Atenção' | 'Alerta de Déficit';
  directive: AIFinancialDirective;
}

export function divisionFinanceScale(division?: 'A' | 'B' | 'C'): number {
  if (division === 'C') return 0.30;
  if (division === 'B') return 0.56;
  return 1.0;
}

/** Monthly projected revenue for a club (TV + sponsors + members + estimated home ticket avg). */
export function estimatedMonthlyRevenueM(save: GameSave, club: Club): number {
  const m = commerce(club);
  const divScale = divisionFinanceScale(club.division ?? save.world?.userDivision ?? 'A');
  const tv = leagueRights(club, save.clubs.length);
  const sponsors = Object.values(m.sponsors).reduce((s, sp) => s + (sp?.monthly ?? 0), 0);
  const members = memberRevenue(club);
  const ticketPerHome = ticketEconomics(club, 'Jogo comum', club.id === save.userClubId ? save.fanConfidence : 72).expectedRevenueM;
  // Roughly 2 home games per month during active season
  const avgTickets = ticketPerHome * 1.9;
  const shirts = m.shirtMonths.at(-1)?.revenue ?? money(0.18 * divScale);
  return money(tv + sponsors + members + avgTickets + shirts);
}

/** Complete cash flow forecast separating free cash, accrued wages, next debits, maintenance & future revenues (PDF p.7). */
export function buildCashFlowForecast(save: GameSave, club: Club): CashFlowForecast {
  const pay = payrollForecast(save, club);
  const reserved = reservedCash(save, club.id);
  const freeCashM = availableCash(save, club);
  const monthlyMaintenanceM = money(clubMaintenance(club) * 4.33);
  const monthlyProjectedRevenueM = estimatedMonthlyRevenueM(save, club);
  const futureSalesReceivableM = money(
    (save.signedSales ?? [])
      .filter(s => s.sellerId === club.id)
      .reduce((sum, s) => sum + s.fee, 0) +
    (save.installments ?? [])
      .filter(i => i.sellerId === club.id)
      .reduce((sum, i) => sum + (i.balanceM ?? i.amountM * i.remaining), 0)
  );
  const netMonthlyFlowM = money(monthlyProjectedRevenueM - pay.monthly - monthlyMaintenanceM);
  const projected3MonthsM = money(freeCashM - pay.bill + netMonthlyFlowM * 3 + futureSalesReceivableM);
  const payrollToRevenuePct = monthlyProjectedRevenueM > 0 ? Math.round((pay.monthly / monthlyProjectedRevenueM) * 100) : 100;

  let health: CashFlowForecast['health'] = 'Saudável';
  if (freeCashM < 0 || projected3MonthsM < 0 || payrollToRevenuePct > 85) health = 'Alerta de Déficit';
  else if (freeCashM < pay.monthly * 2 || netMonthlyFlowM < -0.5 || payrollToRevenuePct > 68) health = 'Atenção';

  const directive = evaluateClubDirective(save, club, freeCashM, pay.monthly, netMonthlyFlowM);

  return {
    cashM: club.budgetMillions,
    reservedCashM: reserved,
    freeCashM,
    accruedPayrollM: pay.accrued,
    nextPayrollBillM: pay.bill,
    nextPayrollClosing: pay.closing,
    monthlyPayrollM: pay.monthly,
    monthlyMaintenanceM,
    monthlyProjectedRevenueM,
    futureSalesReceivableM,
    netMonthlyFlowM,
    projected3MonthsM,
    payrollToRevenuePct,
    health,
    directive,
  };
}

export function evaluateClubDirective(
  save: GameSave,
  club: Club,
  freeCash = availableCash(save, club),
  monthlyPay = weeklyPayroll(club, save) * (52 / 12),
  netFlow?: number
): AIFinancialDirective {
  const flow = netFlow ?? (estimatedMonthlyRevenueM(save, club) - monthlyPay - clubMaintenance(club) * 4.33);
  if (freeCash < monthlyPay * 1.4 || flow < -1.2 || club.budgetMillions < 3) return 'enxugar_folha';
  if (club.facilities.youthAcademy.level >= 3 && club.reputation < 82) return 'revelar_base';
  if (freeCash > monthlyPay * 6 && club.budgetMillions > 28 && flow >= -0.2) return 'investir';
  return 'equilibrar';
}

/** Creates a tracked sell-on profit clause (PDF p.16: e.g., 20% of resale profit). */
export function registerSellOnClause(
  save: GameSave,
  params: {
    player: Player;
    originalSellerId: string;
    buyerId: string;
    originalFeeM: number;
    pct: number;
  }
): void {
  if (params.pct <= 0) return;
  save.sellOnClauses ??= [];
  const clause: SellOnClause = {
    id: `sellon-${save.seasonYear}-${params.player.id}-${params.originalSellerId}`,
    playerId: params.player.id,
    playerName: params.player.name,
    originalSellerId: params.originalSellerId,
    currentOwnerId: params.buyerId,
    originalFeeM: money(params.originalFeeM),
    pct: Math.min(35, Math.max(5, Math.round(params.pct))),
    createdYear: save.seasonYear,
    expiresYear: save.seasonYear + 6,
    cohortYear: params.player.academyCohortYear,
  };
  save.sellOnClauses = [clause, ...save.sellOnClauses.filter(c => c.playerId !== params.player.id)].slice(0, 32);
}

/** Settles any active sell-on profit clause whenever a player is resold for a profit! */
export function settleSellOnClauseOnResale(
  save: GameSave,
  playerId: string,
  resaleFeeM: number,
  resaleClubName: string
): number {
  const list = save.sellOnClauses ?? [];
  const clause = list.find(c => c.playerId === playerId && c.expiresYear >= save.seasonYear);
  if (!clause) return 0;

  save.sellOnClauses = list.filter(c => c.id !== clause.id);
  const profitM = Math.max(0, money(resaleFeeM - clause.originalFeeM));
  if (profitM <= 0) return 0;

  const payoutM = money(profitM * (clause.pct / 100));
  if (!payoutM) return 0;
  // A mais-valia sai da receita do vendedor, mesmo após mudança de divisão.
  const move = (id:string, amount:number) => {
    const active = save.clubs.find(c => c.id === id);
    if (active) {
      recordMoney(save, active, `Mais-valia (${clause.pct}%): revenda de ${clause.playerName}`,
        amount, 'transferencia', `sellon-${id}-${save.seasonYear}-${playerId}`);
      return;
    }
    const foreign = save.world?.foreignClubs.find(c => c.id === id);
    if (foreign) { foreign.budgetMillions = money(foreign.budgetMillions + amount); return; }
    const other = Object.values(save.world?.divisions ?? {}).flatMap(d=>d.clubs).find(c=>c.id===id);
    if (other) {
      other.budgetMillions = money(other.budgetMillions + amount);
      if(other.dehydratedClub) other.dehydratedClub.budgetMillions = other.budgetMillions;
    }
  };
  move(clause.currentOwnerId,-payoutM);
  move(clause.originalSellerId,payoutM);
  const beneficiary = save.clubs.find(c => c.id === clause.originalSellerId);
  // Credit generation revenue history if academy product
  if (clause.cohortYear && save.academyCohorts) {
    const cohort = save.academyCohorts.find(
      c => c.clubId === clause.originalSellerId && c.cohortYear === clause.cohortYear
    );
    const row=save.life?.cohorts.find(g=>g.club===clause.originalSellerId&&g.year===cohort?.cohortYear);
    if(row)row.sales=money(row.sales+payoutM);
    if (cohort) cohort.sellOnRevenueM = money(cohort.sellOnRevenueM + payoutM);
  }

  // Update original decision record if tracked
  const dec = save.careerMemory?.decisions.find(d => d.playerId === playerId && d.clubId === clause.originalSellerId);
  if (dec) {
    dec.sellOnEarnedM = money((dec.sellOnEarnedM ?? 0) + payoutM);
    dec.summary += ` Revendido ao ${resaleClubName} por R$ ${resaleFeeM}M → +R$ ${payoutM}M em mais-valia!`;
  }

  if (clause.originalSellerId === save.userClubId) {
    save.socialPosts.unshift({
      id: `post-sellon-${save.seasonYear}-${playerId}`,
      accountId: 'acc-globobola',
      dateLabel: save.currentDateIso,
      headline: `LUCRO FUTURO! ${beneficiary?.shortName ?? 'Clube'} recebe R$ ${payoutM}M pela revenda de ${clause.playerName}`,
      body: `Transferido ao ${resaleClubName} por R$ ${resaleFeeM}M (lucro de R$ ${profitM}M). A cláusula de ${clause.pct}% rendeu caixa extra imediato!`,
      hashtags: ['#MaisValia', '#GestãoFinanceira'],
      likes: 1850,
      reposts: 310,
      replies: 112,
    });
  }
  return payoutM;
}

/** Fair merit-based end-of-season prize money distributed to ALL clubs (eliminates unfair user-only +18M inflation!). */
export function distributeSeasonEndPrizes(
  save: GameSave,
  standings: Array<{ clubId: string; points: number }>
): void {
  const divScale = divisionFinanceScale(save.world?.userDivision ?? save.clubs[0]?.division ?? 'A');
  const total = standings.length;
  for (let i = 0; i < total; i++) {
    const row = standings[i];
    const club = save.clubs.find(c => c.id === row.clubId);
    if (!club) continue;
    const rank = i + 1;
    // Realistic Brazilian distribution scaled by division:
    // Serie A: 1st ~R$ 16M down to 20th ~R$ 4.5M; Serie B ~56%; Serie C ~30%
    const rankRatio = (total - rank) / Math.max(1, total - 1);
    const leaguePrize = money((4.5 + rankRatio * 11.5) * divScale);
    recordMoney(
      save,
      club,
      `Premiação final da liga (${rank}º lugar)`,
      leaguePrize,
      'premio',
      `prize-league-${save.seasonYear}-${club.id}`
    );

    // National Cup Champion / Finalist bonus
    if (save.cupChampionClubId === club.id) {
      const cupPrize = money(9.5 * Math.max(0.65, divScale));
      recordMoney(
        save,
        club,
        'Premiação: Campeão da Copa Nacional',
        cupPrize,
        'premio',
        `prize-cup-champ-${save.seasonYear}-${club.id}`
      );
    } else {
      const finalFx = save.cupFixtures.find(f => f.cupStage === 'Final' && f.played);
      if (finalFx && (finalFx.homeClubId === club.id || finalFx.awayClubId === club.id)) {
        recordMoney(
          save,
          club,
          'Premiação: Vice-Campeão da Copa Nacional',
          money(4.2 * Math.max(0.65, divScale)),
          'premio',
          `prize-cup-runner-${save.seasonYear}-${club.id}`
        );
      }
    }

    // Natural cost of success & league inflation control (PDF p.15: applies fairly to ALL clubs, user & AI!)
    const cashThreshold = 150 * divScale;
    if (club.budgetMillions > cashThreshold) {
      const excess = club.budgetMillions - cashThreshold;
      const settlement = money(excess * 0.24);
      recordMoney(
        save,
        club,
        'Impostos, bônus de desempenho e reserva patrimonial',
        -settlement,
        'manutencao',
        `fiscal-bonus-${save.seasonYear}-${club.id}`
      );
    }
  }
}

/** AI club financial governance, prudent upgrades, wage cuts & AI-to-AI market deals (called at key windows). */
export function runAIFinancialGovernance(save: GameSave): void {
  const clubMap = new Map(save.clubs.map(c => [c.id, c]));
  const divScale = divisionFinanceScale(save.world?.userDivision ?? 'A');

  // 1. Update every club's financial directive & wage discipline
  for (const club of save.clubs) {
    club.aiDirective = evaluateClubDirective(save, club);
    if (club.id === save.userClubId) continue;

    const monthlyPay = weeklyPayroll(club, save) * (52 / 12);
    // In deficit/tight cash: transfer-list expensive non-essential veterans & trim wages slightly on renewal
    if (club.aiDirective === 'enxugar_folha') {
      const starters = new Set(club.tactic.slots.map(s => s.playerId));
      const expensive = club.players
        .filter(p => !p.loan && !starters.has(p.id) && p.age >= 27)
        .sort((a, b) => b.wageWeekly - a.wageWeekly)
        .slice(0, 2);
      for (const p of expensive) p.transferListed = true;

      // Emergency bridge loan / debt restructuring if severe negative cash (prevents permanent zombie bankruptcy)
      if (club.budgetMillions < -12 * divScale) {
        const relief = money(Math.min(10 * divScale, Math.abs(club.budgetMillions) * 0.55));
        club.budgetMillions = money(club.budgetMillions + relief);
        club.reputation = Math.max(52, club.reputation - 1);
        for (const p of club.players) {
          if (p.wageWeekly > 25 * divScale) p.wageWeekly = Math.max(4, Math.round(p.wageWeekly * 0.92));
        }
      }
    }

    // In surplus: prudently invest in facilities (never below 6 months payroll reserve!)
    if (club.aiDirective === 'investir' && availableCash(save, club) > monthlyPay * 7 + 16 * divScale) {
      const keys = Object.keys(FACILITY_DEFS) as Array<keyof Club['facilities']>;
      const weakest = keys
        .map(k => ({ key: k, st: club.facilities[k], def: FACILITY_DEFS[k] as FacilityDefinition }))
        .filter(x => x.st.level < 5 && x.st.upgradingRoundsLeft === 0)
        .sort((a, b) => a.st.level - b.st.level)[0];
      if (weakest) {
        const cost = weakest.def.upgradeCostsM[weakest.st.level - 1];
        if (availableCash(save, club) > cost + monthlyPay * 5) {
          club.budgetMillions = money(club.budgetMillions - cost);
          weakest.st.level = Math.min(5, weakest.st.level + 1);
        }
      }
    }
  }

  // 2. AI-to-AI transfers during open windows (bounded: max 3 domestic AI deals per window to prevent infinite chains!)
  if (![1, 3, 20, 22].includes(save.currentRound)) return;
  const buyers = save.clubs
    .filter(c => c.id !== save.userClubId && c.aiDirective !== 'enxugar_folha' && hasRoom(save, c) && availableCash(save, c) > 8 * divScale)
    .sort((a, b) => availableCash(save, b) - availableCash(save, a));

  let dealsDone = 0;
  for (const buyer of buyers) {
    if (dealsDone >= 3) break;
    const groups: Player['macroPosition'][] = ['GOL', 'DEF', 'MEI', 'ATA'];
    const targetDepth: Record<Player['macroPosition'], number> = { GOL: 3, DEF: 7, MEI: 7, ATA: 5 };
    const need = groups
      .map(pos => {
        const list = buyer.players.filter(p => p.macroPosition === pos);
        const avg = list.reduce((s, p) => s + p.overall, 0) / Math.max(1, list.length);
        return { pos, missing: targetDepth[pos] - list.length, avg };
      })
      .sort((a, b) => b.missing - a.missing || a.avg - b.avg)[0];
    if (!need) continue;

    const maxSpend = money(Math.min(availableCash(save, buyer) * 0.45, 35 * divScale));
    if (maxSpend < 1.5) continue;

    // Look for listed or surplus players at other AI clubs
    let bestOffer: { seller: Club; player: Player; fee: number } | null = null;
    for (const seller of save.clubs) {
      if (seller.id === buyer.id || seller.id === save.userClubId || seller.players.length <= 18) continue;
      const gkCount = seller.players.filter(p => p.macroPosition === 'GOL').length;
      for (const p of seller.players) {
        if (p.loan || p.macroPosition !== need.pos) continue;
        if (p.macroPosition === 'GOL' && gkCount <= 2) continue;
        if (save.signedSales?.some(s => s.playerId === p.id)) continue;
        const willingSeller = seller.aiDirective === 'enxugar_folha' || p.transferListed || seller.players.length >= 25;
        if (!willingSeller) continue;
        const fee = money(p.marketValue * (p.transferListed ? 0.92 : 1.08));
        if (fee > maxSpend || p.overall < need.avg - 1 || p.age > 32) continue;
        if (!bestOffer || p.overall > bestOffer.player.overall) {
          bestOffer = { seller, player: p, fee };
        }
      }
    }

    if (bestOffer) {
      const { seller, player, fee } = bestOffer;
      // Settle any existing sell-on profit clause!
      settleSellOnClauseOnResale(save, player.id, fee, buyer.name);

      seller.players = seller.players.filter(x => x.id !== player.id);
      buyer.players.push(player);
      player.transferListed = false;
      player.contract = { until: save.seasonYear + 3, status: 'titular' };
      player.formerClubIds = Array.from(new Set([...(player.formerClubIds ?? []), seller.id])).slice(-6);
      // Adjust wage coherently for buyer's division & market level
      player.wageWeekly = Math.max(4, Math.round(player.wageWeekly * (buyer.reputation >= seller.reputation ? 1.08 : 0.95)));

      buyer.budgetMillions = money(buyer.budgetMillions - fee);
      seller.budgetMillions = money(seller.budgetMillions + fee);
      ensureClubShirtNumbers(buyer);
      repairTactics(seller);
      repairTactics(buyer);
      recordRivalryTransfer(save, seller, buyer, player.name);

      // Register sell-on clause if young prospect sold from smaller/academy club
      if (player.age <= 22 && seller.reputation < buyer.reputation && hashSeed(save.id + player.id) % 2 === 0) {
        registerSellOnClause(save, {
          player,
          originalSellerId: seller.id,
          buyerId: buyer.id,
          originalFeeM: fee,
          pct: 20,
        });
      }

      // Refresh clubMap cache
      clubMap.set(buyer.id, buyer);
      clubMap.set(seller.id, seller);
      dealsDone++;
    }
  }
}

/** Calibrates initial squad OVR/wages/marketValue for freshly generated Série B / Série C clubs so the pyramid is coherent! */
export function initializeDivisionClubEconomy(club: Club, division: 'A' | 'B' | 'C'): void {
  club.division = division;
  if (division === 'A') return;
  const scale = divisionFinanceScale(division);
  const ovrShift = division === 'C' ? -9 : -5;
  const maxOvr = division === 'C' ? 71 : 76;
  const minOvr = division === 'C' ? 56 : 62;
  for (const p of club.players) {
    p.overall = Math.max(minOvr, Math.min(maxOvr, p.overall + ovrShift));
    p.potential = Math.max(p.overall, Math.min(maxOvr + 10, p.potential + Math.round(ovrShift * 0.7)));
    const fairWeekly = Math.max(5, Math.round((16 + Math.max(0, p.overall - 54) * 3.0) * scale));
    p.wageWeekly = Math.max(5, Math.min(Math.round(115 * scale), fairWeekly));
    const ageFactor = p.age <= 21 ? 1.25 : p.age <= 26 ? 1.08 : p.age <= 29 ? 0.95 : p.age <= 32 ? 0.68 : 0.36;
    p.marketValue = Math.max(0.2, Number((Math.pow(Math.max(1, p.overall - 50), 1.65) * 0.032 * ageFactor * Math.max(0.45, scale)).toFixed(1)));
  }
  club.commerce = commerce(club);
}

/** Rebalances player wages & default ticket prices on season rollover / relegation to keep all 3 divisions sustainable. */
export function calibrateClubWagesOnRollover(
  club: Club,
  division: 'A' | 'B' | 'C',
  move?: 'promoted' | 'relegated'
): void {
  const scale = divisionFinanceScale(division);
  const maxWage = Math.round(260 * scale);

  // On relegation: activate realistic relegation wage-reduction clause & re-anchor default ticket prices to new division
  if (move === 'relegated' && club.commerce) {
    club.commerce.prices = Object.fromEntries(
      GAME_TYPES.map(t => [t, Object.fromEntries(SECTORS.map(s => [s, fairTicket(club, t, s)]))])
    ) as typeof club.commerce.prices;
  }

  for (const p of club.players) {
    if (p.loan) continue;
    const fairWeekly = division === 'A'
      ? Math.max(8, Math.round(Math.pow(Math.max(1, p.overall - 54), 1.68) * 0.24))
      : Math.max(5, Math.round((16 + Math.max(0, p.overall - 54) * 3.0) * scale));
    if (move === 'relegated' && p.wageWeekly > fairWeekly * 1.1) {
      p.wageWeekly = Math.max(5, Math.round(p.wageWeekly * 0.65));
    } else if (p.wageWeekly > maxWage) {
      p.wageWeekly = Math.max(5, Math.round(p.wageWeekly * 0.78));
    } else if (p.wageWeekly > fairWeekly * 1.22) {
      p.wageWeekly = Math.max(5, Math.round(p.wageWeekly * 0.84));
    } else if (p.age >= 33 && p.wageWeekly > fairWeekly * 1.1) {
      p.wageWeekly = Math.max(5, Math.round(p.wageWeekly * 0.86));
    } else if (p.overall >= 78 && p.wageWeekly < fairWeekly * 0.65) {
      p.wageWeekly = Math.round(p.wageWeekly * 1.12);
    }
    const ageFactor = p.age <= 21 ? 1.25 : p.age <= 26 ? 1.08 : p.age <= 29 ? 0.95 : p.age <= 32 ? 0.68 : 0.36;
    const targetVal = Math.max(0.2, Number((Math.pow(Math.max(1, p.overall - 52), 1.78) * 0.038 * ageFactor * Math.max(0.45, scale)).toFixed(1)));
    p.marketValue = Number((p.marketValue * 0.55 + targetVal * 0.45).toFixed(1));
  }
}
