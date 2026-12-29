import { SAPIA_PRESET_ANSWERS } from './sapiaSimulator.js';

export const SAMPLE_RESUMES = {
  jordanWalloon17: `JORDAN TAYLOR
Walloon, QLD 4306 | 0412 345 678 | jordan.taylor4306@gmail.com
Age: 17 (Year 12 Student) | Reliable Public Transport (Walloon T1 Train — 27 min door-to-door to Riverlink; 10-min walk to IGA Walloon)

AVAILABILITY (Planned around Walloon T1 Train & Rosewood SHS 3pm bell)
- Mon–Wed & Fri (School Term): 5:00pm – 8:00pm (Riverlink) | 3:45pm – 8:30pm (IGA Walloon)
- Thursday Late-Night: 5:00pm – 9:00pm (Riverlink)
- Saturday & Sunday: 7:00am – 8:00pm (Riverlink — backup parent lift on QR trackwork weekends)
- School Holidays: Open 7 days, 7:00am – 9:00pm

EDUCATION
Rosewood State High School — Year 12 (QCE, 96%+ attendance, Cert II Workplace Skills)

EXPERIENCE & COMMUNITY
Canteen Volunteer — Local Junior Rugby League Club (2024–Present)
- Served parents and players during busy half-time rushes, taking cash and EFTPOS payments.
- Troubleshot EFTPOS Wi-Fi dropout onto backup hotspot so the queue kept moving.

Casual Lawn Mowing — 3 Regular Walloon Households (2024–Present)
- Reliable fortnightly schedule; communicate early by text if rain shifts timing.

School P&C Athletics Carnival Sausage Sizzle Volunteer
- Suggested splitting into 4 clear stations so 80+ lunch orders moved through in 25 minutes with zero mix-ups.

REFEREES
Michelle Barnes — Junior Footy Canteen Coordinator | 0418 000 111
David Collins — Year 12 Form Teacher, Rosewood SHS | (07) 5400 0000`,

  liamUncoached17: `LIAM HAYES
Walloon, QLD 4306
Phone: 0412 884 391 | Email: liamhayes2009@gmail.com
Date of Birth: 14/06/2009

Career Objective: Motivated, hardworking, reliable Year 12 student looking for my first casual retail job. Fast learner and team player.

Education: Rosewood State High School (Year 12)
Work Experience: Year 10 Work Experience (1 week, local auto shop) & casual lawn mowing for neighbours.
Skills: Communication, teamwork, fast learner, punctual, computer skills.
References: Available upon request.`,
};

export function createDefaultShifts() {
  return [
    { id: 'mon', day: 'Mon', enabled: false, start: '17:00', end: '20:00' },
    { id: 'tue', day: 'Tue', enabled: true, start: '17:00', end: '20:00' },
    { id: 'wed', day: 'Wed', enabled: false, start: '17:00', end: '20:00' },
    { id: 'thu', day: 'Thu', enabled: true, start: '17:00', end: '21:00' },
    { id: 'fri', day: 'Fri', enabled: true, start: '17:00', end: '20:00' },
    { id: 'sat', day: 'Sat', enabled: true, start: '09:00', end: '17:00' },
    { id: 'sun', day: 'Sun', enabled: true, start: '09:00', end: '17:00' },
  ];
}

export function createDefaultSimInput() {
  return {
    storeId: 'kmart-riverlink',
    departmentId: 'checkout',
    hasWorkRights: true,
    hasLiftForOffHours: false,
    transportAnswer: 'yes-public-transport',
    postingTiming: 'day-1-live',
    aldiListingType: 'junior',
    colesMultiStore: true,
    igaDropTiming: 'quiet-midweek',
    completedSapiaIn48h: true,
    voicemailEnabled: true,
    quietHourFollowUp: true,
    schoolHolidaysAvailable: true,
    shifts: createDefaultShifts(),
    resumeText: SAMPLE_RESUMES.jordanWalloon17,
    sapiaAnswers: { ...SAPIA_PRESET_ANSWERS.strong },
  };
}
