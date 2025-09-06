'use client';

import { useState, useCallback, useRef } from 'react';
import type { ChangeEvent } from 'react';
import { Upload, Inbox } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { Transaction } from '@/lib/types';
import { suggestTransactionCategories } from '@/ai/flows/suggest-transaction-categories';
import { Icons } from './icons';

interface UploadViewProps {
  onDataLoaded: (transactions: Transaction[]) => void;
  onProgress: (progress: { progress: number; message: string }) => void;
}

const parseCSV = (csvText: string): Record<string, string>[] => {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];
  
  const header = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
    if (values.length === header.length) {
      const row = header.reduce((acc, col, index) => {
        acc[col] = values[index];
        return acc;
      }, {} as Record<string, string>);
      rows.push(row);
    }
  }
  return rows;
};

export default function UploadView({ onDataLoaded, onProgress }: UploadViewProps) {
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    setIsProcessing(true);
    onProgress({ progress: 0, message: 'Reading file...' });

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        onProgress({ progress: 5, message: 'Parsing transactions...' });
        
        const parsedData = parseCSV(text);
        if (parsedData.length === 0) {
          throw new Error('Could not parse CSV file. Please ensure it has a header row and data.');
        }

        const transactions: Omit<Transaction, 'category' | 'type'>[] = parsedData.map((row, index) => {
          const date = new Date(row.Date || row.date);
          const description = row.Description || row.description || row.memo || '';
          const amount = parseFloat(row.Amount || row.amount);

          if (isNaN(date.getTime()) || !description || isNaN(amount)) {
            console.warn(`Skipping invalid row ${index + 2}:`, row);
            return null;
          }

          return {
            id: `${date.getTime()}-${index}`,
            date,
            description,
            amount,
          };
        }).filter((t): t is Omit<Transaction, 'category' | 'type'> => t !== null);

        if (transactions.length === 0) {
            throw new Error("No valid transactions found in the file. Check column names (Date, Description, Amount) and data format.");
        }

        const categorizedTransactions: Transaction[] = [];
        onProgress({ progress: 10, message: 'Categorizing transactions with AI...' });

        for (let i = 0; i < transactions.length; i++) {
          const tx = transactions[i];
          const result = await suggestTransactionCategories({ transactionDescription: tx.description });
          
          categorizedTransactions.push({
            ...tx,
            category: result.suggestedCategory || 'Uncategorized',
            type: tx.amount < 0 ? 'expense' : 'income',
          });

          const progress = 10 + (i + 1) / transactions.length * 90;
          onProgress({ progress, message: `Categorizing transaction ${i + 1} of ${transactions.length}` });
        }

        onDataLoaded(categorizedTransactions);
      } catch (error: any) {
        console.error(error);
        toast({
          variant: 'destructive',
          title: 'Processing Failed',
          description: error.message || 'An unknown error occurred while processing the file.',
        });
        setIsProcessing(false);
      }
    };
    reader.readAsText(file);
  }, [onDataLoaded, onProgress, toast]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="container flex min-h-screen items-center justify-center">
      <Card className="w-full max-w-lg text-center shadow-lg animate-fade-in">
        <CardHeader>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icons.logo className="h-8 w-8" />
          </div>
          <CardTitle className="mt-4 font-headline text-3xl">Ephemeral Insights</CardTitle>
          <CardDescription className="text-base">
            Your private, client-side financial analysis sandbox.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 p-8">
          <div className="rounded-lg border-2 border-dashed border-border p-8 text-center">
            <Inbox className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">
              Upload your transaction history (CSV). All data stays on your device.
            </p>
          </div>
          <Input
            type="file"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileChange}
            accept=".csv"
            disabled={isProcessing}
          />
          <Button
            size="lg"
            className="w-full font-semibold"
            onClick={handleButtonClick}
            disabled={isProcessing}
          >
            <Upload className="mr-2 h-5 w-5" />
            {isProcessing ? 'Processing...' : 'Upload File'}
          </Button>
          <p className="text-xs text-muted-foreground">
            By uploading, you agree that all processing is done locally in your browser. No data is sent to any server.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
