'use server';

/**
 * @fileOverview Transaction category suggestion flow.
 *
 * This file defines a Genkit flow that suggests categories for transactions
 * based on their description. It exports:
 * - `suggestTransactionCategories`: The main function to call to get category suggestions.
 * - `SuggestTransactionCategoriesInput`: The input type for the function.
 * - `SuggestTransactionCategoriesOutput`: The output type for the function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestTransactionCategoriesInputSchema = z.object({
  transactionDescription: z
    .string()
    .describe('The description of the transaction to categorize.'),
});
export type SuggestTransactionCategoriesInput = z.infer<
  typeof SuggestTransactionCategoriesInputSchema
>;

const SuggestTransactionCategoriesOutputSchema = z.object({
  suggestedCategory: z
    .string()
    .describe('The suggested category for the transaction.'),
  confidenceScore: z
    .number()
    .describe(
      'A score between 0 and 1 indicating the confidence in the category suggestion.'
    ),
});
export type SuggestTransactionCategoriesOutput = z.infer<
  typeof SuggestTransactionCategoriesOutputSchema
>;

export async function suggestTransactionCategories(
  input: SuggestTransactionCategoriesInput
): Promise<SuggestTransactionCategoriesOutput> {
  return suggestTransactionCategoriesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestTransactionCategoriesPrompt',
  input: {schema: SuggestTransactionCategoriesInputSchema},
  output: {schema: SuggestTransactionCategoriesOutputSchema},
  prompt: `You are a personal finance expert.  Given a transaction description,
you will suggest a category for the transaction, and a confidence score
between 0 and 1 (where 1 is highest confidence).

Transaction Description: {{{transactionDescription}}}
`,
});

const suggestTransactionCategoriesFlow = ai.defineFlow(
  {
    name: 'suggestTransactionCategoriesFlow',
    inputSchema: SuggestTransactionCategoriesInputSchema,
    outputSchema: SuggestTransactionCategoriesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
