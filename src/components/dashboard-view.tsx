'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import type { Transaction, Category } from '@/lib/types';
import { PageHeader } from './page-header';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { DateRange } from 'react-day-picker';
import { addDays, format } from 'date-fns';
import { BarChart, PieChart, LineChart, TrendingUp, CalendarIcon, FileText, Bot, DollarSign, ArrowUpCircle, ArrowDownCircle, Scale } from 'lucide-react';
import { Bar, Pie, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell, Sector } from 'recharts';
import { generateInitialVisualizations } from '@/ai/flows/generate-initial-visualizations';
import { identifySpendingTrends } from '@/ai/flows/identify-spending-trends';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { ScrollArea } from './ui/scroll-area';

interface DashboardViewProps {
  transactions: Transaction[];
  onReset: () => void;
}

const PRESET_DATES = [
  { label: 'Last 7 Days', value: 7 },
  { label: 'Last 30 Days', value: 30 },
  { label: 'Last 90 Days', value: 90 },
  { label: 'This Year', value: 'this_year' },
  { label: 'All Time', value: 'all_time' },
];

const COLORS = ['#946EB0', '#45B8AC', '#5A87C5', '#F2C879', '#E67F63', '#7AC55A'];

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(value);
};

export default function DashboardView({ transactions, onReset }: DashboardViewProps) {
  const [viewTemplate, setViewTemplate] = useLocalStorage('ephemeral-insights-template', {
    datePreset: 'all_time'
  });
  const [date, setDate] = useState<DateRange | undefined>();
  const [datePreset, setDatePreset] = useState<string>(viewTemplate.datePreset);
  const [aiInsights, setAiInsights] = useState<{trends: string, viz: string} | null>(null);

  useEffect(() => {
    handleDatePresetChange(datePreset, true);
  }, [transactions]);
  
  useEffect(() => {
    async function getInsights() {
      const csvData = "Date,Description,Amount,Category\n" + transactions.map(t => `"${t.date.toISOString()}","${t.description}",${t.amount},"${t.category}"`).join("\n");
      const [trendsResult, vizResult] = await Promise.all([
        identifySpendingTrends({ transactionHistory: csvData }),
        generateInitialVisualizations({ financialData: csvData })
      ]);
      setAiInsights({ trends: trendsResult.trends, viz: vizResult.visualizationSuggestions});
    }
    getInsights();
  }, [transactions]);

  const handleDatePresetChange = (value: string, initial = false) => {
    setDatePreset(value);
    if (!initial) setViewTemplate({ datePreset: value });

    const now = new Date();
    if (value === 'all_time') {
      const firstDate = transactions.reduce((min, t) => t.date < min ? t.date : min, new Date());
      setDate({ from: firstDate, to: new Date() });
    } else if (value === 'this_year') {
      setDate({ from: new Date(now.getFullYear(), 0, 1), to: now });
    } else {
      setDate({ from: addDays(now, -parseInt(value)), to: now });
    }
  }

  const filteredTransactions = useMemo(() => {
    if (!date?.from || !date?.to) return transactions;
    return transactions.filter(t => t.date >= date.from! && t.date <= date.to!);
  }, [transactions, date]);

  const { totalIncome, totalExpenses, netFlow, spendingByCategory, spendingOverTime, categories } = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;
    const categoryMap: { [key: string]: { total: number; count: number } } = {};
    const spendingOverTimeMap: { [key: string]: number } = {};

    for (const t of filteredTransactions) {
      if (t.type === 'income') totalIncome += t.amount;
      else totalExpenses += Math.abs(t.amount);
      
      if (t.type === 'expense') {
        if (!categoryMap[t.category]) categoryMap[t.category] = { total: 0, count: 0 };
        categoryMap[t.category].total += Math.abs(t.amount);
        categoryMap[t.category].count++;

        const month = format(t.date, 'yyyy-MM');
        if (!spendingOverTimeMap[month]) spendingOverTimeMap[month] = 0;
        spendingOverTimeMap[month] += Math.abs(t.amount);
      }
    }
    
    const spendingByCategory = Object.entries(categoryMap)
      .map(([name, { total }]) => ({ category: name, amount: total }))
      .sort((a, b) => b.amount - a.amount);
    
    const spendingOverTime = Object.entries(spendingOverTimeMap)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const categories: Category[] = Object.entries(categoryMap).map(([name, data]) => ({ name, ...data }));

    return { totalIncome, totalExpenses, netFlow: totalIncome - totalExpenses, spendingByCategory, spendingOverTime, categories };
  }, [filteredTransactions]);
  
  return (
    <div className="flex min-h-screen flex-col">
      <PageHeader>
        <Button variant="ghost" onClick={onReset}>Start Over</Button>
      </PageHeader>
      <main className="flex-1 p-4 sm:p-6 md:p-8">
        <div className="container mx-auto max-w-7xl space-y-6">
          {/* Controls */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <h2 className="text-2xl font-bold font-headline tracking-tight">Dashboard</h2>
            <div className="ml-auto flex items-center gap-4">
              <Select value={datePreset} onValueChange={handleDatePresetChange}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select date range" />
                </SelectTrigger>
                <SelectContent>
                  {PRESET_DATES.map(p => <SelectItem key={p.label} value={String(p.value)}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className="w-[280px] justify-start text-left font-normal"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date?.from ? (
                      date.to ? (
                        <>
                          {format(date.from, "LLL dd, y")} -{" "}
                          {format(date.to, "LLL dd, y")}
                        </>
                      ) : (
                        format(date.from, "LLL dd, y")
                      )
                    ) : (
                      <span>Pick a date</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    initialFocus
                    mode="range"
                    defaultMonth={date?.from}
                    selected={date}
                    onSelect={setDate}
                    numberOfMonths={2}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Total Income</CardTitle><ArrowUpCircle className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{formatCurrency(totalIncome)}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Total Expenses</CardTitle><ArrowDownCircle className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Net Flow</CardTitle><Scale className="h-4 w-4 text-muted-foreground" /></CardHeader><CardContent><div className={`text-2xl font-bold ${netFlow >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(netFlow)}</div></CardContent></Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 grid gap-6">
                {/* Spending by Category Chart */}
                <Card>
                  <CardHeader><CardTitle className="flex items-center"><PieChart className="mr-2 h-5 w-5" />Spending by Category</CardTitle></CardHeader>
                  <CardContent className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={spendingByCategory.slice(0, 5)} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={100} label>
                          {spendingByCategory.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{backgroundColor: 'hsl(var(--background))'}} formatter={(value: number) => formatCurrency(value)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                
                {/* Spending over Time Chart */}
                <Card>
                  <CardHeader><CardTitle className="flex items-center"><LineChart className="mr-2 h-5 w-5" />Spending Over Time</CardTitle></CardHeader>
                  <CardContent className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={spendingOverTime} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis tickFormatter={(value) => formatCurrency(value)} />
                        <Tooltip contentStyle={{backgroundColor: 'hsl(var(--background))'}} formatter={(value: number) => formatCurrency(value)} />
                        <Legend />
                        <Line type="monotone" dataKey="amount" name="Expenses" stroke="hsl(var(--primary))" strokeWidth={2} activeDot={{ r: 8 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
            </div>
            
            <div className="lg:col-span-1 grid gap-6">
                {/* AI Insights */}
                <Card className="flex flex-col">
                  <CardHeader><CardTitle className="flex items-center"><Bot className="mr-2 h-5 w-5" />AI Insights</CardTitle><CardDescription>Analysis from your data</CardDescription></CardHeader>
                  <CardContent className="flex-1 space-y-4">
                      {aiInsights ? (
                        <div className="space-y-4 text-sm text-muted-foreground">
                            <div><h4 className="font-semibold text-foreground mb-1">Spending Trends</h4><p>{aiInsights.trends}</p></div>
                            <div><h4 className="font-semibold text-foreground mb-1">Visualization Suggestions</h4><p>{aiInsights.viz}</p></div>
                        </div>
                      ) : <p className="text-sm text-muted-foreground">Analyzing...</p>}
                  </CardContent>
                </Card>

                 {/* Category Summary */}
                <Card className="flex flex-col">
                  <CardHeader><CardTitle className="flex items-center"><FileText className="mr-2 h-5 w-5" />Category Summary</CardTitle></CardHeader>
                  <CardContent className="flex-1">
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-4">
                        {categories.map((cat, index) => (
                          <div key={cat.name} className="flex items-center">
                            <div className="h-2 w-2 rounded-full mr-2" style={{backgroundColor: COLORS[index % COLORS.length]}}></div>
                            <div className="flex-1 space-y-1">
                              <p className="text-sm font-medium leading-none">{cat.name}</p>
                              <p className="text-xs text-muted-foreground">{cat.count} transactions</p>
                            </div>
                            <div className="font-medium">{formatCurrency(cat.total)}</div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
            </div>
          </div>
          
          {/* Transactions Table */}
          <Card>
            <CardHeader><CardTitle>Transactions</CardTitle><CardDescription>A detailed list of your transactions.</CardDescription></CardHeader>
            <CardContent>
              <ScrollArea className="h-[500px] w-full">
                <Table>
                  <TableHeader className="sticky top-0 bg-background">
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTransactions.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>{format(t.date, 'MMM dd, yyyy')}</TableCell>
                        <TableCell className="font-medium">{t.description}</TableCell>
                        <TableCell><Badge variant="secondary">{t.category}</Badge></TableCell>
                        <TableCell className={`text-right font-mono ${t.type === 'expense' ? '' : 'text-green-600'}`}>{formatCurrency(t.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
