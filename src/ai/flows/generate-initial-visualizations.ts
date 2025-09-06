// src/ai/flows/generate-initial-visualizations.ts
'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating initial visualizations of financial data.
 *
 * The flow takes financial data as input and returns a description of suggested charts and graphs.
 * - generateInitialVisualizations - A function that generates initial visualization suggestions.
 * - GenerateInitialVisualizationsInput - The input type for the generateInitialVisualizations function.
 * - GenerateInitialVisualizationsOutput - The return type for the generateInitialVisualizations function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateInitialVisualizationsInputSchema = z.object({
  financialData: z
    .string()
    .describe('The financial transaction data in CSV format.'),
});
export type GenerateInitialVisualizationsInput = z.infer<
  typeof GenerateInitialVisualizationsInputSchema
>;

const GenerateInitialVisualizationsOutputSchema = z.object({
  visualizationSuggestions: z
    .string()
    .describe(
      'A description of suggested charts and graphs for visualizing the financial data.'
    ),
});
export type GenerateInitialVisualizationsOutput = z.infer<
  typeof GenerateInitialVisualizationsOutputSchema
>;

export async function generateInitialVisualizations(
  input: GenerateInitialVisualizationsInput
): Promise<GenerateInitialVisualizationsOutput> {
  return generateInitialVisualizationsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateInitialVisualizationsPrompt',
  input: { schema: GenerateInitialVisualizationsInputSchema },
  output: { schema: GenerateInitialVisualizationsOutputSchema },
  prompt: `Given the following financial transaction data in CSV format:"""\n{{{financialData}}}""", suggest a set of charts and graphs that would be most useful for exploring this data, including the reasoning why each chart/graph would be useful.

Consider these basic chart types: bar, pie, and line. Be concise and avoid suggesting many visualizations; focus on the most impactful ones first.`,
});

const generateInitialVisualizationsFlow = ai.defineFlow(
  {
    name: 'generateInitialVisualizationsFlow',
    inputSchema: GenerateInitialVisualizationsInputSchema,
    outputSchema: GenerateInitialVisualizationsOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    return output!;
  }
);
