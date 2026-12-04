import { cardRepository } from '../../data/repositories/CardRepository';
import { journalRepository } from '../../data/repositories/JournalRepository';
import { aiService } from '../../data/remote/aiService';
import { GetAIInterpretation } from './GetAIInterpretation';
import { GetDailyCard } from './GetDailyCard';
import { PerformReading } from './PerformReading';
import { CompleteReading } from './CompleteReading';

export const getDailyCard = new GetDailyCard(cardRepository);
export const performReading = new PerformReading(cardRepository);
export const getAIInterpretation = new GetAIInterpretation(aiService);
export const completeReading = new CompleteReading(getAIInterpretation, journalRepository);
