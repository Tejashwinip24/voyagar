import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { expensesQuery } from "@/lib/queries";
import { useActiveTrip } from "@/hooks/use-active-trip";
import { formatDate, formatMoney } from "@/lib/format";
import { categoryColors, expenseCategories, type ExpenseCategory } from "@/lib/travel-data";

export const Route = createFileRoute("/_authenticated/expenses")({
  head: () => ({
    meta: [
      { title: "Expenses — Voyagr" },
      { name: "description", content: "Track trip spending by category and stay inside your budget." },
      { property: "og:title", content: "Expenses — Voyagr" },
      { property: "og:description", content: "Category-wise expense tracking for your trip." },
    ],
  }),
  component: ExpensesPage,
});

const schema = z.object({
  title: z.string().trim().min(2, "Give the expense a name").max(120),
  amount: z.number().positive("Amount must be greater than zero").max(10000000),
  category: z.string().max(30),
  spent_on: z.string().min(1, "Pick a date"),
});

function ExpensesPage() {
  const { trip } = useActiveTrip();
  const queryClient = useQueryClient();
  const { data: expenses = [] } = useQuery(expensesQuery(trip?.id ?? null));
  const [form, setForm] = useState({
    title: "",
    amount: "",
    category: "food" as ExpenseCategory,
    spent_on: new Date().toISOString().slice(0, 10),
  });

  const add = useMutation({
    mutationFn: async () => {
      const parsed = schema.safeParse({ ...form, amount: Number(form.amount) });
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check the form");
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Sign in first");
      const { error } = await supabase
        .from("expenses")
        .insert({ ...parsed.data, user_id: auth.user.id, trip_id: trip?.id ?? null });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      setForm({ ...form, title: "", amount: "" });
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      toast.success("Expense added");
    },
    onError: (e) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("expenses").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["expenses"] }),
    onError: (e) => toast.error(e.message),
  });

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const budget = Number(trip?.budget ?? 0);
  const pct = budget > 0 ? Math.min(100, Math.round((total / budget) * 100)) : 0;

  const chart = expenseCategories
    .map((c) => ({
      name: c,
      value: expenses.filter((e) => e.category === c).reduce((s, e) => s + Number(e.amount), 0),
    }))
    .filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Expenses</h1>
        <p className="mt-1 text-muted-foreground">
          {trip ? `Tracking spend for ${trip.destination}` : "Tracking all spend"} · {formatMoney(total)} total
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="shadow-card lg:col-span-2">
          <CardHeader>
            <CardTitle>Add an expense</CardTitle>
            <CardDescription>Every entry updates your budget instantly.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">What was it?</Label>
              <Input
                id="title"
                maxLength={120}
                value={form.title}
                placeholder="Beach shack dinner"
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (INR)</Label>
                <Input
                  id="amount"
                  type="number"
                  min={0}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={form.spent_on}
                  onChange={(e) => setForm({ ...form, spent_on: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) => setForm({ ...form, category: v as ExpenseCategory })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" onClick={() => add.mutate()} disabled={add.isPending}>
              Add expense
            </Button>
          </CardContent>
        </Card>

        <Card className="shadow-card lg:col-span-3">
          <CardHeader>
            <CardTitle>Budget & split</CardTitle>
            <CardDescription>
              {budget > 0 ? `${formatMoney(total)} of ${formatMoney(budget)} used (${pct}%)` : "No budget set"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={pct} />
            {chart.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add expenses to see the category breakdown.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={chart} dataKey="value" nameKey="name" innerRadius={55} outerRadius={95}>
                      {chart.map((d) => (
                        <Cell key={d.name} fill={categoryColors[d.name]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => formatMoney(v)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle>History</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {expenses.length === 0 ? (
            <p className="py-4 text-sm text-muted-foreground">No expenses logged yet.</p>
          ) : (
            expenses.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="font-medium">{e.title}</p>
                  <p className="text-sm text-muted-foreground capitalize">
                    {e.category} · {formatDate(e.spent_on)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{formatMoney(Number(e.amount))}</span>
                  <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => remove.mutate(e.id)}>
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}