import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { createClient, type Session } from "@supabase/supabase-js";

const categories = ["Food", "Transport", "Shopping", "Housing", "Health", "Entertainment", "Utilities", "Education", "Other"] as const;
type Category = (typeof categories)[number];
type Kind = "expense" | "income";
type View = "overview" | "transactions" | "budgets" | "insights";
type Transaction = {
  id: string;
  merchant: string;
  category: Category;
  amount: number;
  kind: Kind;
  transaction_date: string;
  note: string;
};
type Budget = { id: string; category: Category; month_start: string; monthly_limit: number };

const envUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? "";
const envKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";
const backendReady = envUrl.startsWith("https://") && envKey.length > 20 && !envKey.includes("your-");
const supabase = backendReady
  ? createClient(envUrl, envKey, {
      auth: {
        storage: window.sessionStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

const categoryHue: Record<Category, string> = {
  Food: "#c88251",
  Transport: "#6792a3",
  Shopping: "#9273aa",
  Housing: "#71865d",
  Health: "#ca7180",
  Entertainment: "#d2a94b",
  Utilities: "#7081b1",
  Education: "#55a18e",
  Other: "#8b918b",
};

function monthStart(offset = 0) {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

function dateInMonth(offset: number, day: number) {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + offset);
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()));
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const initialTransactions: Transaction[] = [
  { id: "demo-1", merchant: "Green Basket Market", category: "Food", amount: 1460, kind: "expense", transaction_date: dateInMonth(0, 3), note: "Weekly groceries" },
  { id: "demo-2", merchant: "Monthly salary", category: "Other", amount: 68500, kind: "income", transaction_date: dateInMonth(0, 2), note: "" },
  { id: "demo-3", merchant: "Metro card", category: "Transport", amount: 780, kind: "expense", transaction_date: dateInMonth(0, 1), note: "" },
  { id: "demo-4", merchant: "Apartment rent", category: "Housing", amount: 16000, kind: "expense", transaction_date: dateInMonth(-1, 28), note: "" },
  { id: "demo-5", merchant: "Nila Pharmacy", category: "Health", amount: 930, kind: "expense", transaction_date: dateInMonth(0, 1), note: "Prescription" },
  { id: "demo-6", merchant: "CloudNine Books", category: "Education", amount: 1250, kind: "expense", transaction_date: dateInMonth(-1, 24), note: "" },
  { id: "demo-7", merchant: "Cedar Cafe", category: "Food", amount: 540, kind: "expense", transaction_date: dateInMonth(0, 1), note: "Lunch with Asha" },
  { id: "demo-8", merchant: "Electricity bill", category: "Utilities", amount: 1870, kind: "expense", transaction_date: dateInMonth(-2, 21), note: "" },
  { id: "demo-9", merchant: "Freelance project", category: "Other", amount: 8500, kind: "income", transaction_date: dateInMonth(-1, 17), note: "" },
  { id: "demo-10", merchant: "City rides", category: "Transport", amount: 940, kind: "expense", transaction_date: dateInMonth(-3, 14), note: "" },
  { id: "demo-11", merchant: "Home supplies", category: "Shopping", amount: 2180, kind: "expense", transaction_date: dateInMonth(-2, 12), note: "" },
  { id: "demo-12", merchant: "Streaming", category: "Entertainment", amount: 299, kind: "expense", transaction_date: dateInMonth(-4, 8), note: "Monthly plan" },
];

const initialBudgets: Budget[] = [
  { id: "budget-food", category: "Food", month_start: monthStart(), monthly_limit: 8500 },
  { id: "budget-transport", category: "Transport", month_start: monthStart(), monthly_limit: 4200 },
  { id: "budget-shopping", category: "Shopping", month_start: monthStart(), monthly_limit: 6000 },
  { id: "budget-health", category: "Health", month_start: monthStart(), monthly_limit: 3000 },
];

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const shared = { fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  let shape: ReactNode;
  switch (name) {
    case "pulse": shape = <><path d="M3 12h4l2.4-7 4.2 14 2.2-7H21" /></>; break;
    case "overview": shape = <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></>; break;
    case "receipt": shape = <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" /><path d="M9 8h6M9 12h6" /></>; break;
    case "wallet": shape = <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M16 14h2M7 5V3h11" /></>; break;
    case "spark": shape = <><path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5L12 3Z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" /></>; break;
    case "plus": shape = <><path d="M12 5v14M5 12h14" /></>; break;
    case "search": shape = <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4 4" /></>; break;
    case "download": shape = <><path d="M12 3v12m-4-4 4 4 4-4" /><path d="M5 17v3h14v-3" /></>; break;
    case "arrow": shape = <><path d="M5 12h14m-6-6 6 6-6 6" /></>; break;
    case "chevron": shape = <><path d="m9 18 6-6-6-6" /></>; break;
    case "close": shape = <><path d="m6 6 12 12M18 6 6 18" /></>; break;
    case "shield": shape = <><path d="M12 3 19 6v5c0 4.7-2.8 8.1-7 10-4.2-1.9-7-5.3-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>; break;
    case "lock": shape = <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>; break;
    case "logout": shape = <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>; break;
    case "dots": shape = <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>; break;
    case "trend": shape = <><path d="m4 16 5-5 4 3 7-8" /><path d="M14 6h6v6" /></>; break;
    case "calendar": shape = <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>; break;
    case "check": shape = <><path d="m5 12 4 4L19 6" /></>; break;
    case "trash": shape = <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>; break;
    case "clock": shape = <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>; break;
    case "fork": shape = <><path d="M6 3v5a3 3 0 0 0 3 3h6a3 3 0 0 1 3 3v7" /><path d="M6 3v7m0 0a3 3 0 1 0 0 6m12 3a2 2 0 1 0 0-4" /></>; break;
    case "route": shape = <><circle cx="6" cy="18" r="2" /><circle cx="18" cy="6" r="2" /><path d="M8 18h3a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3" /></>; break;
    case "bag": shape = <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>; break;
    case "home": shape = <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10m-9 10v-6h4v6" /></>; break;
    case "heart": shape = <><path d="M20.8 8.5c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11a4.7 4.7 0 0 1 8.8-2.2 4.7 4.7 0 0 1 8.8 2.2Z" /></>; break;
    case "play": shape = <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m10 8 6 4-6 4V8Z" /></>; break;
    case "bolt": shape = <><path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z" /></>; break;
    case "book": shape = <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z" /><path d="M4 18a2 2 0 0 1 2-2h14" /></>; break;
    default: shape = <circle cx="12" cy="12" r="8" />;
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" {...shared}>{shape}</svg>;
}

function formatMoney(value: number, compact = false) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(new Date(`${value}T12:00:00`));
}

function currentMonthLabel() {
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date());
}

function categoryIcon(category: Category) {
  const icons: Record<Category, string> = {
    Food: "fork", Transport: "route", Shopping: "bag", Housing: "home", Health: "heart",
    Entertainment: "play", Utilities: "bolt", Education: "book", Other: "dots",
  };
  return icons[category];
}

function csvCell(value: string | number) {
  const raw = String(value);
  const safe = /^[\s]*[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(!backendReady);
  const [previewMode, setPreviewMode] = useState(!backendReady);
  const [aal, setAal] = useState<{ current: string; next: string }>({ current: "aal1", next: "aal1" });
  const [factors, setFactors] = useState<Array<{ id: string; status: string; friendly_name?: string }>>([]);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [budgets, setBudgets] = useState<Budget[]>(initialBudgets);
  const [view, setView] = useState<View>("overview");
  const [modal, setModal] = useState<"transaction" | "budget" | null>(null);
  const [editBudget, setEditBudget] = useState<Budget | null>(null);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [transactionFilter, setTransactionFilter] = useState<"all" | Kind>("all");
  const [setupFactor, setSetupFactor] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaBusy, setMfaBusy] = useState(false);
  const [authTab, setAuthTab] = useState<"signin" | "signup">("signin");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      if (!currentSession) {
        setAal({ current: "aal1", next: "aal1" });
        setFactors([]);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) return;
    let live = true;
    void (async () => {
      const [{ data: assurance }, { data: factorData }] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);
      if (!live) return;
      setAal({ current: assurance?.currentLevel ?? "aal1", next: assurance?.nextLevel ?? "aal1" });
      setFactors(factorData?.all?.map(({ id, status, friendly_name }) => ({ id, status, friendly_name })) ?? []);
    })();
    return () => { live = false; };
  }, [session]);

  useEffect(() => {
    if (!supabase || !session || aal.current !== "aal2") return;
    let live = true;
    setLoading(true);
    void (async () => {
      const start = monthStart(-5);
      const [transactionResult, budgetResult] = await Promise.all([
        supabase.from("transactions").select("id,merchant,category,amount,kind,transaction_date,note")
          .gte("transaction_date", start).order("transaction_date", { ascending: false }).limit(500),
        supabase.from("budgets").select("id,category,month_start,monthly_limit").eq("month_start", monthStart()),
      ]);
      if (!live) return;
      if (transactionResult.error || budgetResult.error) {
        setToast({ text: "We couldn’t load your records. Try refreshing your session.", error: true });
      } else {
        setTransactions((transactionResult.data ?? []).map((row) => ({
          ...row,
          amount: Number(row.amount),
          category: row.category as Category,
          kind: row.kind as Kind,
          note: row.note ?? "",
        })));
        setBudgets((budgetResult.data ?? []).map((row) => ({
          ...row,
          monthly_limit: Number(row.monthly_limit),
          category: row.category as Category,
        })));
      }
      setLoading(false);
    })();
    return () => { live = false; };
  }, [session, aal.current]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const isMfaVerified = session ? aal.current === "aal2" : true;
  const isDemo = !session;
  const currentMonthTransactions = useMemo(
    () => transactions.filter((item) => item.transaction_date.startsWith(monthStart().slice(0, 7))),
    [transactions],
  );
  const monthExpenses = currentMonthTransactions.filter((item) => item.kind === "expense").reduce((sum, item) => sum + item.amount, 0);
  const monthIncome = currentMonthTransactions.filter((item) => item.kind === "income").reduce((sum, item) => sum + item.amount, 0);
  const monthNet = monthIncome - monthExpenses;
  const savingsRate = monthIncome > 0 ? Math.max(0, Math.round((monthNet / monthIncome) * 100)) : 0;
  const monthBudgets = budgets.filter((budget) => budget.month_start === monthStart());
  const budgetSpent = (category: Category) => currentMonthTransactions
    .filter((item) => item.kind === "expense" && item.category === category)
    .reduce((sum, item) => sum + item.amount, 0);
  const expenseByCategory = categories.map((category) => ({
    category,
    amount: currentMonthTransactions.filter((item) => item.kind === "expense" && item.category === category)
      .reduce((sum, item) => sum + item.amount, 0),
  })).filter((item) => item.amount > 0).sort((a, b) => b.amount - a.amount);
  const largestCategory = expenseByCategory[0];

  const visibleTransactions = transactions
    .filter((item) => transactionFilter === "all" || item.kind === transactionFilter)
    .filter((item) => `${item.merchant} ${item.category} ${item.note}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.transaction_date.localeCompare(a.transaction_date));

  const monthBars = Array.from({ length: 6 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (5 - index));
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return {
      label: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(date),
      income: transactions.filter((item) => item.kind === "income" && item.transaction_date.startsWith(monthKey)).reduce((sum, item) => sum + item.amount, 0),
      expense: transactions.filter((item) => item.kind === "expense" && item.transaction_date.startsWith(monthKey)).reduce((sum, item) => sum + item.amount, 0),
      active: monthKey === monthStart().slice(0, 7),
    };
  });
  const chartMax = Math.max(1, ...monthBars.flatMap((bar) => [bar.income, bar.expense]));

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true);
    setAuthMessage("");
    try {
      if (authTab === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
        if (!data.session) setAuthMessage("Check your inbox to confirm your email, then sign in here.");
        else setAuthMessage("Account created. Set up your authenticator in the next step.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
      }
    } catch {
      setAuthMessage(authTab === "signin" ? "Sign-in failed. Check your details and try again." : "We couldn’t create that account. Check your details and try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function beginMfaSetup() {
    if (!supabase) return;
    setMfaBusy(true);
    setToast(null);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "FinPulse authenticator" });
      if (error) throw error;
      setSetupFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch {
      setToast({ text: "We couldn’t start authenticator setup. Try again in a moment.", error: true });
    } finally {
      setMfaBusy(false);
    }
  }

  async function verifyMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setMfaBusy(true);
    try {
      let factorId = setupFactor?.id;
      if (!factorId) {
        factorId = factors.find((factor) => factor.status === "verified")?.id;
      }
      if (!factorId) throw new Error("No verified authenticator was found.");
      const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
      if (challengeError) throw challengeError;
      const { error } = await supabase.auth.mfa.verify({ factorId, challengeId: challenge.id, code: mfaCode });
      if (error) throw error;
      setMfaCode("");
      setSetupFactor(null);
      const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      setAal({ current: assurance?.currentLevel ?? "aal1", next: assurance?.nextLevel ?? "aal1" });
      setToast({ text: "Two-step verification is on. Your records are unlocked." });
    } catch {
      setToast({ text: "That code didn’t match. Check your authenticator and try again.", error: true });
    } finally {
      setMfaBusy(false);
    }
  }

  async function restartMfaSetup(factorId: string) {
    if (!supabase) return;
    setMfaBusy(true);
    try {
      const { error } = await supabase.auth.mfa.unenroll({ factorId });
      if (error) throw error;
      setFactors((current) => current.filter((factor) => factor.id !== factorId));
      setSetupFactor(null);
      setToast({ text: "Incomplete setup cleared. Start again when you’re ready." });
    } catch {
      setToast({ text: "We couldn’t clear the incomplete setup. Try again.", error: true });
    } finally {
      setMfaBusy(false);
    }
  }

  async function saveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const merchant = String(form.get("merchant") ?? "").trim().slice(0, 80);
    const amount = Number(form.get("amount"));
    const category = String(form.get("category")) as Category;
    const kind = String(form.get("kind")) as Kind;
    const transactionDate = String(form.get("transaction_date"));
    const note = String(form.get("note") ?? "").trim().slice(0, 240);
    if (!merchant || merchant.length > 80 || !categories.includes(category) || !["expense", "income"].includes(kind)
      || !Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99 || !transactionDate || transactionDate > new Date().toISOString().slice(0, 10)) {
      setToast({ text: "Check the transaction details and try again.", error: true });
      return;
    }
    setLoading(true);
    try {
      let saved: Transaction;
      if (session && supabase) {
        const { data, error } = await supabase.from("transactions").insert({
          user_id: session.user.id,
          merchant,
          amount: Math.round(amount * 100) / 100,
          category,
          kind,
          transaction_date: transactionDate,
          note,
        }).select("id,merchant,category,amount,kind,transaction_date,note").single();
        if (error) throw error;
        saved = { ...data, amount: Number(data.amount), category: data.category as Category, kind: data.kind as Kind, note: data.note ?? "" };
      } else {
        saved = { id: crypto.randomUUID(), merchant, amount: Math.round(amount * 100) / 100, category, kind, transaction_date: transactionDate, note };
      }
      setTransactions((current) => [saved, ...current]);
      setModal(null);
      setToast({ text: "Transaction added." });
    } catch {
      setToast({ text: "We couldn’t save this transaction. Check your connection and try again.", error: true });
    } finally {
      setLoading(false);
    }
  }

  async function saveBudget(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category")) as Category;
    const amount = Number(form.get("monthly_limit"));
    if (!categories.includes(category) || !Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99) {
      setToast({ text: "Enter a valid monthly amount.", error: true });
      return;
    }
    setLoading(true);
    try {
      let saved: Budget;
      if (session && supabase) {
        const { data, error } = await supabase.from("budgets").upsert({
          user_id: session.user.id,
          category,
          month_start: monthStart(),
          monthly_limit: Math.round(amount * 100) / 100,
        }, { onConflict: "user_id,category,month_start" }).select("id,category,month_start,monthly_limit").single();
        if (error) throw error;
        saved = { ...data, category: data.category as Category, monthly_limit: Number(data.monthly_limit) };
      } else {
        saved = { id: editBudget?.id ?? crypto.randomUUID(), category, month_start: monthStart(), monthly_limit: Math.round(amount * 100) / 100 };
      }
      setBudgets((current) => [...current.filter((item) => !(item.category === category && item.month_start === monthStart())), saved]);
      setModal(null);
      setEditBudget(null);
      setToast({ text: "Budget saved." });
    } catch {
      setToast({ text: "We couldn’t save this budget. Try again in a moment.", error: true });
    } finally {
      setLoading(false);
    }
  }

  async function deleteTransaction(transaction: Transaction) {
    try {
      if (session && supabase) {
        const { error } = await supabase.from("transactions").delete().eq("id", transaction.id);
        if (error) throw error;
      }
      setTransactions((current) => current.filter((item) => item.id !== transaction.id));
      setToast({ text: "Transaction removed." });
    } catch {
      setToast({ text: "We couldn’t remove this transaction. Try again.", error: true });
    }
  }

  async function signOut() {
    if (supabase) await supabase.auth.signOut();
    setPreviewMode(false);
    setView("overview");
  }

  function exportTransactions() {
    const headers = ["Date", "Description", "Category", "Type", "Amount (INR)"];
    const rows = visibleTransactions.map((item) => [item.transaction_date, item.merchant, item.category, item.kind, item.amount]);
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `finpulse-transactions-${monthStart().slice(0, 7)}.csv`;
    link.click();
    const objectUrl = link.href;
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }

  function openBudgetEditor(budget?: Budget) {
    setEditBudget(budget ?? null);
    setModal("budget");
  }

  if (backendReady && !authReady) {
    return <div className="boot-screen"><div className="boot-mark"><Icon name="pulse" size={24} /></div><span>Opening your secure workspace…</span></div>;
  }

  if (backendReady && !session && !previewMode) {
    return (
      <div className="auth-shell">
        <div className="auth-brand"><a className="brand" href="#"><span className="brand-mark"><Icon name="pulse" /></span>FinPulse</a><span className="secure-label"><Icon name="lock" size={14} /> Secure sign in</span></div>
        <div className="auth-layout">
          <div className="auth-copy">
            <p className="eyebrow"><span className="eyebrow-dot" /> A clearer view of your money</p>
            <h1>Your finances,<br /><em>in rhythm.</em></h1>
            <p>Know where your money goes. Set a pace that feels right. Make the next decision with confidence.</p>
            <div className="auth-proof"><span><Icon name="shield" size={16} /> TOTP protected</span><span><Icon name="lock" size={15} /> Private by design</span></div>
          </div>
          <form className="auth-card" onSubmit={handleAuth}>
            <div className="auth-tabs" role="tablist" aria-label="Account access">
              <button type="button" className={authTab === "signin" ? "active" : ""} onClick={() => { setAuthTab("signin"); setAuthMessage(""); }}>Sign in</button>
              <button type="button" className={authTab === "signup" ? "active" : ""} onClick={() => { setAuthTab("signup"); setAuthMessage(""); }}>Create account</button>
            </div>
            <h2>{authTab === "signin" ? "Welcome back" : "Start with a clear picture"}</h2>
            <p className="auth-card-intro">{authTab === "signin" ? "Use your email and password to continue." : "Your data is private to your account."}</p>
            <label className="field-label" htmlFor="auth-email">Email address</label>
            <input id="auth-email" autoComplete="email" type="email" required maxLength={254} value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} placeholder="you@example.com" />
            <label className="field-label" htmlFor="auth-password">Password</label>
            <input id="auth-password" autoComplete={authTab === "signin" ? "current-password" : "new-password"} type="password" required minLength={12} maxLength={128} value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} placeholder="At least 12 characters" />
            {authMessage && <p className="form-message" role="status">{authMessage}</p>}
            <button className="button button-primary button-full" type="submit" disabled={authBusy}>{authBusy ? "Please wait…" : authTab === "signin" ? "Continue securely" : "Create account"}<Icon name="arrow" /></button>
            <p className="auth-security-note"><Icon name="shield" size={15} /> Two-step verification is required before financial records can be viewed.</p>
            <button className="text-button auth-demo" type="button" onClick={() => setPreviewMode(true)}>Explore the session-only demo <Icon name="arrow" size={15} /></button>
          </form>
        </div>
        <div className="auth-footer"><span>FinPulse · Financial tracker</span><span>We never ask for bank passwords or card details.</span></div>
      </div>
    );
  }

  if (session && !isMfaVerified) {
    const verifiedFactor = factors.some((factor) => factor.status === "verified");
    const unverifiedFactor = factors.find((factor) => factor.status === "unverified");
    const challengeRequired = aal.next === "aal2" && verifiedFactor;
    return (
      <div className="auth-shell mfa-shell">
        <div className="auth-brand"><a className="brand" href="#"><span className="brand-mark"><Icon name="pulse" /></span>FinPulse</a><span className="secure-label"><Icon name="lock" size={14} /> Records locked</span></div>
        <div className="mfa-card">
          <div className="mfa-icon"><Icon name="shield" size={26} /></div>
          <p className="eyebrow"><span className="eyebrow-dot" /> Extra protection for your records</p>
          <h1>{challengeRequired ? "Check it’s you." : "Add a second step."}</h1>
          <p className="mfa-description">{challengeRequired ? "Enter the six-digit code from your authenticator app to unlock your private workspace." : "Set up an authenticator app to protect your financial information. Your data stays locked until verification is complete."}</p>
          {!challengeRequired && !setupFactor && (
            <div className="mfa-start">
              <div className="mfa-benefit"><span>01</span><div><strong>Scan once</strong><small>Use 1Password, Apple Passwords, Google Authenticator, or another TOTP app.</small></div></div>
              <div className="mfa-benefit"><span>02</span><div><strong>Verify a code</strong><small>Only a verified code can unlock your records.</small></div></div>
              {unverifiedFactor ? <><p className="form-message">A previous setup wasn’t finished. Clear it and set up a fresh authenticator.</p><button className="button button-primary button-full" type="button" disabled={mfaBusy} onClick={() => void restartMfaSetup(unverifiedFactor.id)}>{mfaBusy ? "Clearing…" : "Restart authenticator setup"}<Icon name="arrow" /></button></> : <button className="button button-primary button-full" type="button" disabled={mfaBusy} onClick={() => void beginMfaSetup()}>{mfaBusy ? "Preparing…" : "Set up authenticator"}<Icon name="arrow" /></button>}
            </div>
          )}
          {setupFactor && (
            <div className="mfa-setup-content">
              <div className="qr-frame"><img src={setupFactor.qr} alt="Authenticator setup QR code" /></div>
              <p className="qr-caption">Scan with your authenticator app</p>
              <details className="secret-details"><summary>Can’t scan? Enter setup key</summary><code>{setupFactor.secret}</code></details>
              <form className="mfa-form" onSubmit={verifyMfa}>
                <label className="field-label" htmlFor="mfa-code">Six-digit code</label>
                <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" />
                <button className="button button-primary button-full" type="submit" disabled={mfaBusy || mfaCode.length !== 6}>{mfaBusy ? "Verifying…" : "Verify and continue"}<Icon name="arrow" /></button>
              </form>
            </div>
          )}
          {challengeRequired && (
            <form className="mfa-form" onSubmit={verifyMfa}>
              <label className="field-label" htmlFor="mfa-code">Authenticator code</label>
              <input id="mfa-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required maxLength={6} value={mfaCode} onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" />
              <button className="button button-primary button-full" type="submit" disabled={mfaBusy || mfaCode.length !== 6}>{mfaBusy ? "Verifying…" : "Unlock FinPulse"}<Icon name="arrow" /></button>
            </form>
          )}
          <button className="text-button signout-link" type="button" onClick={() => void signOut()}><Icon name="logout" size={15} /> Sign out</button>
        </div>
        <div className="auth-footer"><span>End-to-end access control</span><span>Row policies enforce your verified session.</span></div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand sidebar-brand" href="#overview" onClick={() => setView("overview")}><span className="brand-mark"><Icon name="pulse" /></span><span>FinPulse</span></a>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {([
            ["overview", "Overview", "overview"],
            ["transactions", "Transactions", "receipt"],
            ["budgets", "Budgets", "wallet"],
            ["insights", "Insights", "spark"],
          ] as const).map(([key, label, icon]) => (
            <button key={key} type="button" className={`nav-item ${view === key ? "selected" : ""}`} onClick={() => setView(key)}><Icon name={icon} size={18} /><span>{label}</span>{key === "transactions" && <span className="nav-count">{transactions.length}</span>}</button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-security"><div className="security-symbol"><Icon name="shield" size={17} /></div><div><strong>{isDemo ? "Private demo" : "Protected"}</strong><span>{isDemo ? "Session-only sample data" : "TOTP + row-level access"}</span></div><span className="security-dot" /></div>
        <div className="sidebar-user">
          <div className="user-avatar">{session?.user.email?.slice(0, 1).toUpperCase() ?? "N"}</div>
          <div className="user-info"><strong>{session?.user.email?.split("@")[0] ?? "My workspace"}</strong><span>{isDemo ? "Preview mode" : "Personal account"}</span></div>
          {session ? <button className="icon-button logout-button" type="button" aria-label="Sign out" title="Sign out" onClick={() => void signOut()}><Icon name="logout" size={16} /></button> : <button className="icon-button" type="button" aria-label="Sign in" title="Sign in" onClick={() => setPreviewMode(false)}><Icon name="arrow" size={16} /></button>}
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><Icon name="pulse" /></span><span>FinPulse</span></div>
          <div className="breadcrumb"><span>Workspace</span><Icon name="chevron" size={13} /><strong>{view[0].toUpperCase() + view.slice(1)}</strong></div>
          <div className="topbar-actions">
            <span className="date-chip"><Icon name="calendar" size={15} /> {currentMonthLabel()}</span>
            {session ? <button className="top-avatar" type="button" title="Sign out" onClick={() => void signOut()}>{session.user.email?.slice(0, 1).toUpperCase()}</button> : <button className="button button-outline top-signin" type="button" onClick={() => setPreviewMode(false)}>Sign in</button>}
          </div>
        </header>

        <div className="page-content">
          {isDemo && <div className="demo-banner"><span><span className="demo-pulse" /> Preview with sample data <span className="demo-separator">·</span> changes stay in this tab</span>{backendReady ? <button type="button" onClick={() => setPreviewMode(false)}>Sign in for private records <Icon name="arrow" size={15} /></button> : <span className="demo-setup-hint">Connect Supabase to enable your private account</span>}</div>}
          {view === "overview" && <>
            <div className="page-heading"><div><p className="eyebrow">{currentMonthLabel()} <span className="heading-divider">/</span> your money, at a glance</p><h1>Good to see you<span className="heading-period">.</span></h1><p className="page-subtitle">A little clarity goes a long way. Here’s how things are moving.</p></div><button className="button button-primary" type="button" onClick={() => setModal("transaction")}><Icon name="plus" size={17} /> Add transaction</button></div>
            <section className="metric-grid" aria-label="Monthly summary">
              <MetricCard label="Total income" value={formatMoney(monthIncome)} detail="Money in this month" icon="arrow" tone="mint" />
              <MetricCard label="Total spending" value={formatMoney(monthExpenses)} detail="Across all categories" icon="receipt" tone="peach" />
              <MetricCard label="Net cash flow" value={formatMoney(monthNet)} detail={monthNet >= 0 ? "You’re in the green" : "Spending is above income"} icon="trend" tone="lavender" />
              <MetricCard label="Savings rate" value={`${savingsRate}%`} detail="Of this month’s income" icon="spark" tone="yellow" />
            </section>
            <section className="overview-grid">
              <article className="panel cashflow-panel">
                <div className="panel-heading"><div><h2>Cash flow</h2><p>Income and spending over the last six months</p></div><span className="legend"><i className="legend-income" /> Income <i className="legend-spending" /> Spending</span></div>
                <div className="chart-wrap" role="img" aria-label="Bar chart showing income and spending for the last six months">
                  <div className="chart-y-labels"><span>{formatMoney(chartMax, true)}</span><span>{formatMoney(chartMax * .66, true)}</span><span>{formatMoney(chartMax * .33, true)}</span><span>₹0</span></div>
                  <div className="bar-chart">
                    <div className="chart-gridline grid-one" /><div className="chart-gridline grid-two" /><div className="chart-gridline grid-three" />
                    {monthBars.map((bar) => <div className={`bar-month ${bar.active ? "current" : ""}`} key={`${bar.label}-${bar.active}`}>
                      <div className="bars"><div className="bar income-bar" style={{ height: `${Math.max(bar.income ? 3 : 0, bar.income / chartMax * 100)}%` }} title={`Income ${formatMoney(bar.income)}`} /><div className="bar spending-bar" style={{ height: `${Math.max(bar.expense ? 3 : 0, bar.expense / chartMax * 100)}%` }} title={`Spending ${formatMoney(bar.expense)}`} /></div>
                      <span>{bar.label}</span>
                    </div>)}
                  </div>
                </div>
                <div className="chart-footer"><span><i className="small-dot positive" /> Net cash flow this month</span><strong>{formatMoney(monthNet)}</strong></div>
              </article>
              <article className="panel budget-panel">
                <div className="panel-heading"><div><h2>Budget pulse</h2><p>Your monthly category limits</p></div><button type="button" className="text-button" onClick={() => setView("budgets")}>See all <Icon name="arrow" size={14} /></button></div>
                {monthBudgets.length ? <div className="budget-progress-list">{monthBudgets.slice(0, 4).map((budget) => <BudgetProgress key={budget.id} budget={budget} spent={budgetSpent(budget.category)} onEdit={() => openBudgetEditor(budget)} />)}</div> : <EmptyState icon="wallet" title="No budgets yet" body="Give your spending a gentle boundary." action="Create a budget" onClick={() => openBudgetEditor()} />}
                <button className="budget-add-row" type="button" onClick={() => openBudgetEditor()}><span className="budget-add-icon"><Icon name="plus" size={15} /></span><span>Add a category budget</span><Icon name="chevron" size={15} /></button>
              </article>
            </section>
            <section className="overview-grid secondary-grid">
              <article className="panel activity-panel">
                <div className="panel-heading"><div><h2>Recent activity</h2><p>The latest movement in your tracker</p></div><button type="button" className="text-button" onClick={() => setView("transactions")}>View all <Icon name="arrow" size={14} /></button></div>
                {transactions.length ? <TransactionList transactions={transactions.slice().sort((a, b) => b.transaction_date.localeCompare(a.transaction_date)).slice(0, 5)} onDelete={deleteTransaction} /> : <EmptyState icon="receipt" title="A fresh start" body="Add a transaction to begin your story." action="Add transaction" onClick={() => setModal("transaction")} />}
              </article>
              <article className="panel category-panel">
                <div className="panel-heading"><div><h2>Where it goes</h2><p>This month’s spending mix</p></div><button type="button" className="panel-icon-button" aria-label="Open spending insights" onClick={() => setView("insights")}><Icon name="arrow" size={16} /></button></div>
                {expenseByCategory.length ? <><div className="category-total"><strong>{formatMoney(monthExpenses)}</strong><span>total spending</span></div><div className="category-stack" aria-label="Spending by category">{expenseByCategory.map(({ category, amount }) => <span key={category} style={{ width: `${amount / monthExpenses * 100}%`, backgroundColor: categoryHue[category] }} title={`${category} ${formatMoney(amount)}`} />)}</div><div className="category-breakdown">{expenseByCategory.slice(0, 4).map(({ category, amount }) => <div className="category-breakdown-row" key={category}><span className="category-dot" style={{ backgroundColor: categoryHue[category] }} /><span>{category}</span><strong>{formatMoney(amount)}</strong></div>)}</div></> : <EmptyState icon="spark" title="Nothing to chart yet" body="Your spending insights will take shape here." />}
              </article>
            </section>
            <footer className="page-footer"><span><Icon name="shield" size={14} /> Your numbers stay yours.</span><span>FinPulse · Built for a more mindful money routine</span></footer>
          </>}

          {view === "transactions" && <>
            <div className="page-heading"><div><p className="eyebrow">Your money in motion</p><h1>Transactions<span className="heading-period">.</span></h1><p className="page-subtitle">A clear, searchable record of what came in and went out.</p></div><button className="button button-primary" type="button" onClick={() => setModal("transaction")}><Icon name="plus" size={17} /> Add transaction</button></div>
            <section className="panel transaction-page-panel">
              <div className="transaction-toolbar"><div className="filter-pills" role="group" aria-label="Filter transactions">{(["all", "expense", "income"] as const).map((filter) => <button type="button" key={filter} className={transactionFilter === filter ? "active" : ""} onClick={() => setTransactionFilter(filter)}>{filter === "all" ? "All activity" : filter === "expense" ? "Expenses" : "Income"}</button>)}</div><div className="toolbar-right"><label className="search-box"><Icon name="search" size={17} /><input aria-label="Search transactions" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search activity" /></label><button type="button" className="button button-outline export-button" onClick={exportTransactions}><Icon name="download" size={16} /> Export CSV</button></div></div>
              <TransactionList transactions={visibleTransactions} onDelete={deleteTransaction} showNote />
              {!visibleTransactions.length && <EmptyState icon="search" title="No matching activity" body="Try another search or add a new transaction." action={search ? "Clear search" : "Add transaction"} onClick={() => search ? setSearch("") : setModal("transaction")} />}
              <div className="table-footnote"><span><Icon name="lock" size={13} /> Private to your account</span><span>{visibleTransactions.length} record{visibleTransactions.length === 1 ? "" : "s"} · last six months</span></div>
            </section>
            <footer className="page-footer"><span><Icon name="shield" size={14} /> Your numbers stay yours.</span><span>FinPulse · Built for a more mindful money routine</span></footer>
          </>}

          {view === "budgets" && <>
            <div className="page-heading"><div><p className="eyebrow">A plan with room to breathe</p><h1>Your budgets<span className="heading-period">.</span></h1><p className="page-subtitle">Set a monthly pace for the categories that matter to you.</p></div><button className="button button-primary" type="button" onClick={() => openBudgetEditor()}><Icon name="plus" size={17} /> Add budget</button></div>
            <div className="budget-summary-strip"><div><span>Monthly limit</span><strong>{formatMoney(monthBudgets.reduce((sum, item) => sum + item.monthly_limit, 0))}</strong></div><div><span>Spent so far</span><strong>{formatMoney(monthBudgets.reduce((sum, item) => sum + budgetSpent(item.category), 0))}</strong></div><div><span>Categories planned</span><strong>{monthBudgets.length}</strong></div><div className="summary-progress"><span>Overall plan</span><div className="overall-track"><span style={{ width: `${Math.min(100, monthBudgets.reduce((sum, item) => sum + budgetSpent(item.category), 0) / Math.max(1, monthBudgets.reduce((sum, item) => sum + item.monthly_limit, 0)) * 100)}%` }} /></div></div></div>
            <section className="budget-card-grid">{monthBudgets.map((budget) => <BudgetCard key={budget.id} budget={budget} spent={budgetSpent(budget.category)} onEdit={() => openBudgetEditor(budget)} />)}<button type="button" className="new-budget-card" onClick={() => openBudgetEditor()}><span className="new-budget-plus"><Icon name="plus" size={22} /></span><strong>Make a little plan</strong><span>Set a limit for another category</span></button></section>
            {!monthBudgets.length && <div className="empty-budget-note">You haven’t set a budget this month yet. Choose a category and start small.</div>}
            <footer className="page-footer"><span><Icon name="shield" size={14} /> Your numbers stay yours.</span><span>FinPulse · Built for a more mindful money routine</span></footer>
          </>}

          {view === "insights" && <>
            <div className="page-heading"><div><p className="eyebrow">Small patterns, useful perspective</p><h1>Money insights<span className="heading-period">.</span></h1><p className="page-subtitle">A few signals from the records you’ve added this month.</p></div><button className="button button-outline" type="button" onClick={exportTransactions}><Icon name="download" size={16} /> Export data</button></div>
            <section className="insight-grid">
              <article className="panel insight-feature"><div className="insight-orbit"><Icon name="spark" size={25} /></div><p className="eyebrow">This month’s savings pace</p><strong className="insight-number">{savingsRate}<small>%</small></strong><p>{monthIncome > 0 ? `You kept ${formatMoney(Math.max(0, monthNet))} from ${formatMoney(monthIncome)} in income this month.` : "Add your income to see how your savings pace is moving."}</p><div className="insight-track"><span style={{ width: `${Math.min(100, savingsRate)}%` }} /></div></article>
              <article className="panel insight-stat"><span className="insight-label">Largest category</span><div className="insight-stat-main"><span className="category-icon" style={{ backgroundColor: `${categoryHue[largestCategory?.category ?? "Other"]}18`, color: categoryHue[largestCategory?.category ?? "Other"] }}><Icon name={categoryIcon(largestCategory?.category ?? "Other")} size={18} /></span><div><strong>{largestCategory?.category ?? "—"}</strong><small>{largestCategory ? formatMoney(largestCategory.amount) : "No spending recorded"}</small></div></div><span className="insight-stat-foot">of your spending this month</span></article>
              <article className="panel insight-stat"><span className="insight-label">Tracked transactions</span><div className="insight-stat-main"><span className="category-icon category-icon-sage"><Icon name="receipt" size={18} /></span><div><strong>{currentMonthTransactions.length}</strong><small>this month</small></div></div><span className="insight-stat-foot">Your data, entered by you</span></article>
            </section>
            <section className="overview-grid insight-detail-grid"><article className="panel"><div className="panel-heading"><div><h2>Spending by category</h2><p>Sorted from highest to lowest this month</p></div></div>{expenseByCategory.length ? <div className="insight-category-list">{expenseByCategory.map(({ category, amount }) => <div key={category} className="insight-category-row"><span className="category-dot" style={{ backgroundColor: categoryHue[category] }} /><span>{category}</span><div className="insight-inline-track"><span style={{ width: `${amount / (largestCategory?.amount || 1) * 100}%`, backgroundColor: categoryHue[category] }} /></div><strong>{formatMoney(amount)}</strong></div>)}</div> : <EmptyState icon="spark" title="No patterns yet" body="Add a few transactions and your insights will appear here." />}</article>
              <article className="panel gentle-note"><span className="note-mark"><Icon name="spark" size={18} /></span><p className="eyebrow">A gentle nudge</p><h2>{monthBudgets.length ? "You’re making a plan." : "Start with one small goal."}</h2><p>{monthBudgets.length ? `${monthBudgets.filter((item) => budgetSpent(item.category) <= item.monthly_limit).length} of ${monthBudgets.length} budgeted categories are within their monthly limit so far.` : "A simple category budget can make everyday decisions feel a little clearer."}</p><button type="button" className="text-button" onClick={() => setView("budgets")}>{monthBudgets.length ? "Review your budgets" : "Create a budget"}<Icon name="arrow" size={15} /></button></article></section>
            <footer className="page-footer"><span><Icon name="shield" size={14} /> Your numbers stay yours.</span><span>Insights are descriptive, not financial advice.</span></footer>
          </>}
        </div>
      </main>

      {modal && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><p className="eyebrow">{modal === "transaction" ? "Keep your records close" : currentMonthLabel()}</p><h2 id="modal-title">{modal === "transaction" ? "Add a transaction" : editBudget ? "Adjust your budget" : "Set a monthly budget"}</h2></div><button className="icon-button modal-close" type="button" aria-label="Close dialog" onClick={() => { setModal(null); setEditBudget(null); }}><Icon name="close" size={19} /></button></div>
        {modal === "transaction" ? <form className="form-grid" onSubmit={saveTransaction}>
          <div className="kind-toggle form-span-two" role="group" aria-label="Transaction type"><label><input type="radio" name="kind" value="expense" defaultChecked /><span>Expense</span></label><label><input type="radio" name="kind" value="income" /><span>Income</span></label></div>
          <label className="form-field form-span-two"><span>Description</span><input name="merchant" required maxLength={80} placeholder="e.g. Groceries, monthly salary" autoFocus /></label>
          <label className="form-field"><span>Amount</span><div className="amount-input"><span>₹</span><input name="amount" type="number" required min="0.01" max="9999999999.99" step="0.01" placeholder="0.00" /></div></label>
          <label className="form-field"><span>Category</span><select name="category" defaultValue="Food">{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
          <label className="form-field form-span-two"><span>Date</span><input name="transaction_date" type="date" required max={new Date().toISOString().slice(0, 10)} defaultValue={new Date().toISOString().slice(0, 10)} /></label>
          <label className="form-field form-span-two"><span>Note <small>Optional</small></span><textarea name="note" maxLength={240} rows={2} placeholder="Add a little context…" /></label>
          <div className="form-actions form-span-two"><span><Icon name="lock" size={13} /> Saved privately to your account</span><button className="button button-primary" type="submit" disabled={loading}>{loading ? "Saving…" : "Save transaction"}</button></div>
        </form> : <form className="form-grid" onSubmit={saveBudget}>
          <label className="form-field form-span-two"><span>Category</span><select name="category" defaultValue={editBudget?.category ?? "Food"}>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
          <label className="form-field form-span-two"><span>Monthly limit</span><div className="amount-input"><span>₹</span><input name="monthly_limit" type="number" required min="0.01" max="9999999999.99" step="0.01" defaultValue={editBudget?.monthly_limit ?? ""} placeholder="0.00" autoFocus /></div></label>
          <p className="budget-form-note form-span-two">A budget is a guide, not a rule. You can change it any time.</p>
          <div className="form-actions form-span-two"><span><Icon name="lock" size={13} /> Private to your account</span><button className="button button-primary" type="submit" disabled={loading}>{loading ? "Saving…" : "Save budget"}</button></div>
        </form>}
      </section></div>}
      {toast && <div className={`toast ${toast.error ? "toast-error" : ""}`} role="status"><span className="toast-mark"><Icon name={toast.error ? "close" : "check"} size={15} /></span>{toast.text}<button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}><Icon name="close" size={14} /></button></div>}
      {loading && session && <div className="sync-indicator"><span /> Saving securely</div>}
    </div>
  );
}

function MetricCard({ label, value, detail, icon, tone }: { label: string; value: string; detail: string; icon: string; tone: string }) {
  return <article className="metric-card"><div className={`metric-icon tone-${tone}`}><Icon name={icon} size={18} /></div><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong><span className="metric-detail">{detail}</span></article>;
}

function BudgetProgress({ budget, spent, onEdit }: { budget: Budget; spent: number; onEdit: () => void }) {
  const ratio = spent / Math.max(1, budget.monthly_limit);
  return <button type="button" className="budget-progress-item" onClick={onEdit} aria-label={`Edit ${budget.category} budget`}><div className="budget-row-top"><span className="budget-category"><span className="category-dot" style={{ backgroundColor: categoryHue[budget.category] }} />{budget.category}</span><span className="budget-amounts">{formatMoney(spent)} <i>/</i> {formatMoney(budget.monthly_limit)}</span></div><div className="progress-track"><span className={ratio >= 1 ? "over-budget" : ""} style={{ width: `${Math.min(100, ratio * 100)}%`, backgroundColor: ratio >= 1 ? "#d57663" : categoryHue[budget.category] }} /></div></button>;
}

function BudgetCard({ budget, spent, onEdit }: { budget: Budget; spent: number; onEdit: () => void }) {
  const ratio = spent / Math.max(1, budget.monthly_limit);
  return <article className="budget-card"><div className="budget-card-top"><span className="category-icon" style={{ color: categoryHue[budget.category], backgroundColor: `${categoryHue[budget.category]}18` }}><Icon name={categoryIcon(budget.category)} size={19} /></span><button className="panel-icon-button" type="button" aria-label={`Edit ${budget.category} budget`} onClick={onEdit}><Icon name="dots" size={17} /></button></div><p className="budget-card-label">{budget.category}</p><strong className="budget-card-number">{formatMoney(spent)}<small> / {formatMoney(budget.monthly_limit)}</small></strong><div className="progress-track large-progress"><span className={ratio >= 1 ? "over-budget" : ""} style={{ width: `${Math.min(100, ratio * 100)}%`, backgroundColor: ratio >= 1 ? "#d57663" : categoryHue[budget.category] }} /></div><div className="budget-card-foot"><span>{formatMoney(Math.max(0, budget.monthly_limit - spent))} left</span><span>{Math.min(100, Math.round(ratio * 100))}%</span></div></article>;
}

function TransactionList({ transactions, onDelete, showNote = false }: { transactions: Transaction[]; onDelete: (transaction: Transaction) => void; showNote?: boolean }) {
  return <div className="transaction-list">{transactions.map((transaction) => <div className="transaction-row" key={transaction.id}><span className="category-icon" style={{ color: categoryHue[transaction.category], backgroundColor: `${categoryHue[transaction.category]}18` }}><Icon name={categoryIcon(transaction.category)} size={17} /></span><div className="transaction-description"><strong>{transaction.merchant}</strong>{showNote && transaction.note && <small>{transaction.note}</small>}<span>{transaction.category}</span></div><span className="transaction-date">{formatDate(transaction.transaction_date)}</span><strong className={`transaction-amount ${transaction.kind === "income" ? "income" : ""}`}>{transaction.kind === "income" ? "+" : "−"}{formatMoney(transaction.amount)}</strong><button type="button" className="transaction-delete" aria-label={`Remove ${transaction.merchant}`} title="Remove transaction" onClick={() => void onDelete(transaction)}><Icon name="trash" size={15} /></button></div>)}</div>;
}

function EmptyState({ icon, title, body, action, onClick }: { icon: string; title: string; body: string; action?: string; onClick?: () => void }) {
  return <div className="empty-state"><span className="empty-icon"><Icon name={icon} size={19} /></span><strong>{title}</strong><p>{body}</p>{action && onClick && <button type="button" className="text-button" onClick={onClick}>{action}<Icon name="arrow" size={14} /></button>}</div>;
}

export default App;
