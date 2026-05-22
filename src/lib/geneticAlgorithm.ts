// Genetic Algorithm Timetable Generator

export interface GASubject {
  id: string;
  name: string;
  color: string;
  priority: number; // 1-5, higher = more important
  dailyTarget: number; // minutes
  examDate?: string | null; // ISO date YYYY-MM-DD
}

/**
 * Effective priority that boosts subjects with upcoming exams.
 * - exam in <=3 days: +4 boost (max weight)
 * - exam in <=7 days: +3
 * - exam in <=14 days: +2
 * - exam in <=30 days: +1
 */
export function effectivePriority(s: GASubject): number {
  let p = s.priority || 3;
  if (s.examDate) {
    const days = Math.ceil((new Date(s.examDate).getTime() - Date.now()) / 86400000);
    if (days >= 0) {
      if (days <= 3) p += 4;
      else if (days <= 7) p += 3;
      else if (days <= 14) p += 2;
      else if (days <= 30) p += 1;
    }
  }
  return Math.max(1, Math.min(p, 10));
}

export interface GAConfig {
  subjects: GASubject[];
  weeklyHours: number;
  dailyTargetHours: number;
  preferredSlots: string[]; // 'morning' | 'afternoon' | 'evening' | 'night'
  breakDuration: number; // minutes
  breakFrequency: number; // every N slots
}

export interface TimetableSlot {
  day: number; // 0=Mon, 6=Sun
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  subjectId: string | null;
  subjectName: string;
  color: string;
  type: 'study' | 'break' | 'revision';
}

type Chromosome = TimetableSlot[];

const DAYS = 7;
const SLOT_DURATION = 45; // minutes per study slot
const TIME_RANGES: Record<string, [number, number]> = {
  morning: [6, 12],
  afternoon: [12, 16],
  evening: [16, 20],
  night: [20, 23],
};

function generateTimeSlots(preferred: string[]): { start: number; end: number }[] {
  const slots: { start: number; end: number }[] = [];
  const ranges = preferred.length > 0 ? preferred : ['morning', 'afternoon', 'evening'];
  
  for (const pref of ranges) {
    const [startH, endH] = TIME_RANGES[pref] || [8, 20];
    for (let h = startH; h < endH; h++) {
      for (const m of [0]) {
        const startMin = h * 60 + m;
        const endMin = startMin + SLOT_DURATION;
        if (endMin <= endH * 60) {
          slots.push({ start: startMin, end: endMin });
        }
      }
    }
  }
  return slots;
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

function createRandomChromosome(config: GAConfig): Chromosome {
  const timeSlots = generateTimeSlots(config.preferredSlots);
  const chromosome: Chromosome = [];
  const { subjects, breakDuration, breakFrequency } = config;
  
  if (subjects.length === 0) return [];

  // Calculate total weekly slots needed
  const totalWeeklyMinutes = config.weeklyHours * 60;
  const slotsPerDay = Math.ceil(config.dailyTargetHours * 60 / SLOT_DURATION);

  for (let day = 0; day < DAYS; day++) {
    let slotCount = 0;
    const availableSlots = [...timeSlots];
    
    // Shuffle available slots
    for (let i = availableSlots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [availableSlots[i], availableSlots[j]] = [availableSlots[j], availableSlots[i]];
    }

    const daySlots = availableSlots.slice(0, Math.min(slotsPerDay + 2, availableSlots.length));
    daySlots.sort((a, b) => a.start - b.start);

    for (let i = 0; i < daySlots.length && slotCount < slotsPerDay + 2; i++) {
      slotCount++;
      
      // Insert break every N slots
      if (breakFrequency > 0 && slotCount > 0 && slotCount % breakFrequency === 0) {
        chromosome.push({
          day,
          startTime: minutesToTime(daySlots[i].start),
          endTime: minutesToTime(daySlots[i].start + breakDuration),
          subjectId: null,
          subjectName: 'Break',
          color: '#64748b',
          type: 'break',
        });
        continue;
      }

      // Pick a subject weighted by effective priority (boosted by exam proximity)
      const weights = subjects.map(s => effectivePriority(s));
      const totalWeight = weights.reduce((a, b) => a + b, 0);
      let rand = Math.random() * totalWeight;
      let chosen = subjects[0];
      for (let si = 0; si < subjects.length; si++) {
        rand -= weights[si];
        if (rand <= 0) { chosen = subjects[si]; break; }
      }

      // Occasionally add revision slot
      const isRevision = Math.random() < 0.15;

      chromosome.push({
        day,
        startTime: minutesToTime(daySlots[i].start),
        endTime: minutesToTime(daySlots[i].end),
        subjectId: chosen.id,
        subjectName: chosen.name,
        color: chosen.color,
        type: isRevision ? 'revision' : 'study',
      });
    }
  }

  return chromosome;
}

function fitness(chromosome: Chromosome, config: GAConfig): number {
  let score = 100;
  const { subjects } = config;
  if (subjects.length === 0) return 0;

  // 1. Subject distribution — should be roughly equal (weighted by priority)
  const subjectMinutes: Record<string, number> = {};
  subjects.forEach(s => { subjectMinutes[s.id] = 0; });
  
  for (const slot of chromosome) {
    if (slot.type !== 'break' && slot.subjectId) {
      subjectMinutes[slot.subjectId] = (subjectMinutes[slot.subjectId] || 0) + SLOT_DURATION;
    }
  }

  const totalPriority = subjects.reduce((a, b) => a + effectivePriority(b), 0);
  const totalStudyMins = Object.values(subjectMinutes).reduce((a, b) => a + b, 0);
  
  for (const s of subjects) {
    const expected = (effectivePriority(s) / totalPriority) * totalStudyMins;
    const actual = subjectMinutes[s.id] || 0;
    const deviation = Math.abs(actual - expected) / Math.max(expected, 1);
    score -= deviation * 10;
  }

  // 2. Penalize same subject repeated consecutively on same day
  for (let day = 0; day < DAYS; day++) {
    const daySlots = chromosome.filter(s => s.day === day);
    for (let i = 1; i < daySlots.length; i++) {
      if (daySlots[i].subjectId && daySlots[i].subjectId === daySlots[i - 1].subjectId) {
        score -= 5;
      }
    }
  }

  // 3. Reward having breaks
  const breakCount = chromosome.filter(s => s.type === 'break').length;
  score += Math.min(breakCount * 2, 15);

  // 4. Reward revision slots
  const revisionCount = chromosome.filter(s => s.type === 'revision').length;
  score += Math.min(revisionCount * 3, 15);

  // 5. Penalize too many slots in one day (fatigue)
  for (let day = 0; day < DAYS; day++) {
    const dayStudySlots = chromosome.filter(s => s.day === day && s.type !== 'break').length;
    if (dayStudySlots > 6) score -= (dayStudySlots - 6) * 5;
  }

  // 6. Reward daily goal completion
  const dailyGoalMins = config.dailyTargetHours * 60;
  for (let day = 0; day < DAYS; day++) {
    const dayMins = chromosome.filter(s => s.day === day && s.type !== 'break').length * SLOT_DURATION;
    if (dayMins >= dailyGoalMins * 0.8) score += 3;
  }

  return Math.max(0, score);
}

function crossover(parent1: Chromosome, parent2: Chromosome): Chromosome {
  // Single-point crossover by day
  const crossDay = Math.floor(Math.random() * DAYS);
  const child: Chromosome = [];
  
  for (const slot of parent1) {
    if (slot.day <= crossDay) child.push({ ...slot });
  }
  for (const slot of parent2) {
    if (slot.day > crossDay) child.push({ ...slot });
  }
  
  return child;
}

function mutate(chromosome: Chromosome, config: GAConfig, rate = 0.15): Chromosome {
  const mutated = chromosome.map(slot => ({ ...slot }));
  const { subjects } = config;
  
  for (let i = 0; i < mutated.length; i++) {
    if (Math.random() < rate && mutated[i].type !== 'break' && subjects.length > 0) {
      // Swap to random subject
      const newSubject = subjects[Math.floor(Math.random() * subjects.length)];
      mutated[i].subjectId = newSubject.id;
      mutated[i].subjectName = newSubject.name;
      mutated[i].color = newSubject.color;
    }
    if (Math.random() < rate * 0.3) {
      // Toggle revision
      if (mutated[i].type === 'study') mutated[i].type = 'revision';
      else if (mutated[i].type === 'revision') mutated[i].type = 'study';
    }
  }
  
  return mutated;
}

export function generateTimetable(config: GAConfig): { timetable: TimetableSlot[]; fitnessScore: number } {
  if (config.subjects.length === 0) return { timetable: [], fitnessScore: 0 };

  const POPULATION_SIZE = 50;
  const GENERATIONS = 100;
  const ELITISM = 5;

  // Initialize population
  let population: Chromosome[] = [];
  for (let i = 0; i < POPULATION_SIZE; i++) {
    population.push(createRandomChromosome(config));
  }

  for (let gen = 0; gen < GENERATIONS; gen++) {
    // Evaluate fitness
    const scored = population.map(c => ({ chromosome: c, score: fitness(c, config) }));
    scored.sort((a, b) => b.score - a.score);

    // Check convergence
    if (gen > 50 && scored[0].score === scored[ELITISM].score) break;

    const nextPop: Chromosome[] = [];

    // Elitism
    for (let i = 0; i < ELITISM; i++) {
      nextPop.push(scored[i].chromosome);
    }

    // Tournament selection + crossover + mutation
    while (nextPop.length < POPULATION_SIZE) {
      // Tournament selection
      const pick = () => {
        const a = scored[Math.floor(Math.random() * scored.length)];
        const b = scored[Math.floor(Math.random() * scored.length)];
        return a.score >= b.score ? a.chromosome : b.chromosome;
      };

      const p1 = pick();
      const p2 = pick();
      let child = crossover(p1, p2);
      child = mutate(child, config);
      nextPop.push(child);
    }

    population = nextPop;
  }

  // Return best
  const final = population.map(c => ({ chromosome: c, score: fitness(c, config) }));
  final.sort((a, b) => b.score - a.score);

  // Sort timetable by day then time
  const best = final[0].chromosome.sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    return a.startTime.localeCompare(b.startTime);
  });

  return { timetable: best, fitnessScore: Math.round(final[0].score) };
}
