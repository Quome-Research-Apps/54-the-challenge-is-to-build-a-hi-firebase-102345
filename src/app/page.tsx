'use client';

import { useState, useMemo } from 'react';
import type { Transaction } from '@/lib/types';
import UploadView from '@/components/upload-view';
import DashboardView from '@/components/dashboard-view';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Icons } from '@/components/icons';

function LoadingState({ progress, message }: { progress: number; message: string }) {
  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center justify-center gap-2 text-xl font-headline">
            <Icons.logo className="h-6 w-6" />
            Ephemeral Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center text-sm text-muted-foreground">{message}</div>
          <Progress value={progress} className="w-full" />
          <div className="text-center text-xs text-muted-foreground font-mono">{Math.round(progress)}%</div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function Home() {
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [progress, setProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [isDataReady, setIsDataReady] = useState(false);

  const handleDataLoaded = (loadedTransactions: Transaction[]) => {
    setTransactions(loadedTransactions);
    setProgress(100);
    setTimeout(() => setIsDataReady(true), 500); // Short delay for transition
  };

  const handleReset = () => {
    setTransactions(null);
    setProgress(0);
    setLoadingMessage('');
    setIsDataReady(false);
  };

  const handleProgress = ({ progress, message }: { progress: number; message:string }) => {
    setProgress(progress);
    setLoadingMessage(message);
  };

  const currentView = useMemo(() => {
    if (!transactions) {
      return <UploadView onDataLoaded={handleDataLoaded} onProgress={handleProgress} />;
    }
    if (!isDataReady) {
      return <LoadingState progress={progress} message={loadingMessage} />;
    }
    return <DashboardView transactions={transactions} onReset={handleReset} />;
  }, [transactions, isDataReady, progress, loadingMessage]);

  return (
    <main className="min-h-screen bg-background">
      {currentView}
    </main>
  );
}
