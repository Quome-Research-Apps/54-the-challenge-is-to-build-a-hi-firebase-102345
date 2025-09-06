'use server';

/**
 * @fileOverview Identifies spending trends from transaction history.
 *
 * - identifySpendingTrends - A function that analyzes transaction data and identifies spending trends.
 * - IdentifySpendingTrendsInput - The input type for the identifySpendingTrends function.
 * - IdentifySpendingTrendsOutput - The return type for the identifySpendingTrends function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const IdentifySpendingTrendsInputSchema = z.object({
  transactionHistory: z.string().describe('A string containing transaction history data (e.g., CSV data).'),
});
export type IdentifySpendingTrendsInput = z.infer<typeof IdentifySpendingTrendsInputSchema>;

const IdentifySpendingTrendsOutputSchema = z.object({
  trends: z.string().describe('A summary of the identified spending trends.'),
});
export type IdentifySpendingTrendsOutput = z.infer<typeof IdentifySpendingTrendsOutputSchema>;

export async function identifySpendingTrends(input: IdentifySpendingTrendsInput): Promise<IdentifySpendingTrendsOutput> {
  return identifySpendingTrendsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'identifySpendingTrendsPrompt',
  input: {schema: IdentifySpendingTrendsInputSchema},
  output: {schema: IdentifySpendingTrendsOutputSchema},
  prompt: `You are a financial analyst. Analyze the following transaction history and identify key spending trends, such as increases or decreases in spending in specific categories over time.\n\nTransaction History:\n\n{{{transactionHistory}}}\n\nProvide a concise summary of the identified trends in a few sentences.`,
});

const identifySpendingTrendsFlow = ai.defineFlow(
  {
    name: 'identifySpendingTrendsFlow',
    inputSchema: IdentifySpendingTrendsInputSchema,
    outputSchema: IdentifySpendingTrendsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
