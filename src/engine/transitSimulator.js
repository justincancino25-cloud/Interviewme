// Real Walloon Station (T1 Ipswich / Rosewood Line) Clock-Time Transit Simulator.
// Grounded in verified Translink QLD T1 timetable patterns:
// - Walloon -> Ipswich (Platform 1): hourly at :13 (13 min ride -> arrives Ipswich :26).
//   Weekdays start ~04:23; Saturdays/Sundays start ~06:13.
// - Ipswich -> Walloon (Platform 2): hourly at :34 (13 min ride -> arrives Walloon :47).
//   Safe late-evening return runs up to ~22:34 (arr Walloon 22:47); final late service ~00:34.
// - Ipswich Station <-> Riverlink Shopping Centre: 14 min walk (1.06 km) or 5 min Route 515 bus.
// - Flat Translink fare: $0.50 per journey across all legs.

export function parseHHMM(str) {
  if (!str || !/^\d{1,2}:\d{2}$/.test(str)) return null;
  const [h, m] = str.split(':').map(Number);
  if (h < 0 || h > 24 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatHHMM(totalMinutes) {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/**
 * Simulates a single proposed shift (e.g. Thu 16:30 - 21:00) from Walloon QLD without a car.
 */
export function simulateShiftCommute(shift, store, hasLiftForOffHours = false) {
  const startMin = parseHHMM(shift.start);
  const endMin = parseHHMM(shift.end);
  if (startMin === null || endMin === null || endMin <= startMin) {
    return {
      ...shift,
      status: 'FAIL',
      summary: 'Invalid shift start/end clock times.',
      outboundDetail: null,
      returnDetail: null,
    };
  }

  // Case 1: Walkable Walloon Local (IGA Walloon)
  if (!store.commute.hourlyTrainConstraint) {
    const leaveHome = startMin - 15;
    const arriveHome = endMin + 12;
    return {
      ...shift,
      status: 'PASS',
      summary: `Walkable from Walloon ($0.00). Leave ${formatHHMM(leaveHome)}, home by ${formatHHMM(arriveHome)}.`,
      outboundDetail: `Walk 10 min → arrive 5 min early (${formatHHMM(startMin - 5)})`,
      returnDetail: `Walk home → back by ${formatHHMM(arriveHome)}`,
      fareRoundTrip: 0,
    };
  }

  // Case 2: Walloon Station T1 Train Corridor (Riverlink / Booval Fair / Redbank Plaza)
  const isWeekend = shift.day === 'Sat' || shift.day === 'Sun';
  const firstOutboundTrain = isWeekend ? 6 * 60 + 13 : 4 * 60 + 23; // 06:13 weekend / 04:23 weekday
  const lastSafeIpswichReturn = 22 * 60 + 34; // 10:34 PM Ipswich -> 10:47 PM Walloon (safe teen cut-off)
  const transferAndWalkToStore = store.commute.durationMinutes - 13; // 15 min Riverlink walk/buffer; 25 min Booval

  // Find latest hourly Walloon (:13) train that gets candidate to store at least 5 mins early
  // Arrival at store = trainDep + 13 + transferAndWalkToStore
  const requiredTrainDep = startMin - 5 - 13 - transferAndWalkToStore;

  let chosenOutbound = null;
  // Build candidate outbound trains (:13 each hour, plus 04:23 weekday first train)
  const outboundTrains = [];
  if (!isWeekend) outboundTrains.push(4 * 60 + 23);
  for (let h = isWeekend ? 6 : 5; h <= 22; h++) {
    outboundTrains.push(h * 60 + 13);
  }
  for (const dep of outboundTrains) {
    if (dep >= firstOutboundTrain && dep <= requiredTrainDep) {
      chosenOutbound = dep;
    }
  }

  // Return trip: leave store 5 min after shift end + walk/transfer back to Ipswich Station
  const reachIpswichStation = endMin + 5 + transferAndWalkToStore;
  // Hourly Ipswich -> Walloon departures at :34
  let chosenReturn = null;
  for (let h = 6; h <= 23; h++) {
    const dep = h * 60 + 34;
    if (dep >= reachIpswichStation) {
      chosenReturn = dep;
      break;
    }
  }

  // Check outbound failure (too early for first Walloon train)
  if (chosenOutbound === null) {
    if (hasLiftForOffHours) {
      return {
        ...shift,
        status: 'WARN',
        summary: `Starts too early for Walloon's first ${isWeekend ? '6:13 AM weekend' : '4:23 AM weekday'} train—relies on your confirmed car lift.`,
        outboundDetail: `Lift required (first train would arrive too late for ${formatHHMM(startMin)})`,
        returnDetail: chosenReturn
          ? `Return T1 train ${formatHHMM(chosenReturn)} from Ipswich → Walloon ${formatHHMM(chosenReturn + 13)}`
          : 'Lift required for return',
        fareRoundTrip: 0.5,
      };
    }
    return {
      ...shift,
      status: 'FAIL',
      summary: `IMPOSSIBLE BY TRAIN: First ${isWeekend ? 'weekend' : 'weekday'} Walloon train (${formatHHMM(firstOutboundTrain)}) arrives at ${store.hub} at ${formatHHMM(firstOutboundTrain + 13 + transferAndWalkToStore)} — LATE for a ${formatHHMM(startMin)} shift.`,
      outboundDetail: `Stranded outbound (no car lift)`,
      returnDetail: null,
      fareRoundTrip: 1.0,
    };
  }

  // Check return failure (too late / unsafe midnight wait)
  if (chosenReturn === null || chosenReturn > lastSafeIpswichReturn) {
    if (hasLiftForOffHours) {
      return {
        ...shift,
        status: 'WARN',
        summary: `Finishes past safe Walloon evening train window (${formatHHMM(endMin)})—relies on your confirmed lift home.`,
        outboundDetail: `Catch ${formatHHMM(chosenOutbound)} T1 train → arrive store ${formatHHMM(chosenOutbound + 13 + transferAndWalkToStore)}`,
        returnDetail: `Lift home required after ${formatHHMM(endMin)} finish`,
        fareRoundTrip: 0.5,
      };
    }
    return {
      ...shift,
      status: 'FAIL',
      summary: `STRANDED / UNSAFE RETURN: Finishing at ${formatHHMM(endMin)} reaches Ipswich Station at ${formatHHMM(reachIpswichStation)}, missing safe hourly Walloon trains (last safe train 10:34 PM → Walloon 10:47 PM).`,
      outboundDetail: `Catch ${formatHHMM(chosenOutbound)} T1 train`,
      returnDetail: `No safe hourly return train after ${formatHHMM(reachIpswichStation)}`,
      fareRoundTrip: 1.0,
    };
  }

  const arriveStore = chosenOutbound + 13 + transferAndWalkToStore;
  const bufferMins = startMin - arriveStore;
  const arriveWalloon = chosenReturn + 13;

  // Helpful real-world warning if hourly gap forces >45 min early wait
  const waitNote =
    bufferMins >= 45
      ? ` (hourly train means arriving ${bufferMins} min early—normal for Walloon commuters)`
      : ` (${bufferMins} min buffer)`;

  return {
    ...shift,
    status: 'PASS',
    summary: `Train-safe ($1.00 return): Catch ${formatHHMM(chosenOutbound)} Walloon train → at store ${formatHHMM(arriveStore)}${waitNote}; return ${formatHHMM(chosenReturn)} from Ipswich → Walloon ${formatHHMM(arriveWalloon)}.`,
    outboundDetail: `Walloon ${formatHHMM(chosenOutbound)} → Ipswich ${formatHHMM(chosenOutbound + 13)} → Store ${formatHHMM(arriveStore)}`,
    returnDetail: `Leave store ${formatHHMM(endMin + 5)} → Ipswich ${formatHHMM(chosenReturn)} → Walloon ${formatHHMM(arriveWalloon)}`,
    fareRoundTrip: 1.0,
  };
}

/**
 * Evaluates a candidate's entire weekly timetable against the store's real commute & peak roster windows.
 */
export function simulateWeeklyTimetable(shifts, store, hasLiftForOffHours = false) {
  const activeShifts = (shifts || []).filter((s) => s.enabled);
  const results = activeShifts.map((s) => simulateShiftCommute(s, store, hasLiftForOffHours));

  const failedShifts = results.filter((r) => r.status === 'FAIL');
  const warnShifts = results.filter((r) => r.status === 'WARN');
  const passShifts = results.filter((r) => r.status === 'PASS');

  // Check coverage against real Queensland retail peak windows (only counting feasible PASS/WARN shifts)
  const feasible = results.filter((r) => r.status !== 'FAIL');
  const coversThuLate = feasible.some((s) => s.day === 'Thu' && parseHHMM(s.start) <= 17 * 60 && parseHHMM(s.end) >= 20 * 60 + 30);
  const coversSaturday = feasible.some((s) => s.day === 'Sat' && parseHHMM(s.end) - parseHHMM(s.start) >= 240);
  const coversSunday = feasible.some((s) => s.day === 'Sun' && parseHHMM(s.end) - parseHHMM(s.start) >= 240);
  const coversWeekdayAfterSchool = feasible.some(
    (s) => ['Mon', 'Tue', 'Wed', 'Fri'].includes(s.day) && parseHHMM(s.start) <= 16 * 60 + 30 && parseHHMM(s.end) >= 19 * 60
  );

  const totalWeeklyHours = feasible.reduce((sum, s) => sum + Math.max(0, (parseHHMM(s.end) - parseHHMM(s.start)) / 60), 0);
  const peakHits = [coversThuLate, coversSaturday, coversSunday].filter(Boolean).length;

  return {
    results,
    failedShifts,
    warnShifts,
    passShifts,
    coversThuLate,
    coversSaturday,
    coversSunday,
    coversWeekdayAfterSchool,
    peakHits,
    totalWeeklyHours: Math.round(totalWeeklyHours * 10) / 10,
  };
}
