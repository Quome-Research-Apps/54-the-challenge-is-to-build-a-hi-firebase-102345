import { config } from 'dotenv';
config();

import '@/ai/flows/suggest-transaction-categories.ts';
import '@/ai/flows/identify-spending-trends.ts';
import '@/ai/flows/generate-initial-visualizations.ts';