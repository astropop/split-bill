"use client";

import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Pencil, Trash2, Save, ArrowRight } from "lucide-react";

interface Transaction {
  id: number;
  name: string;
  amount: number;
  image: string | null;
}

interface Snapshot {
  id: number;
  label: string;
  data: {
    transactions: Transaction[];
    groupName: string;
    currencySymbol: string;
  };
}

interface Transfer {
  from: string;
  to: string;
  amount: number;
}

interface ParticipantFormData {
  payerName: string;
  amount: string;
}

interface GroupFormData {
  groupName: string;
}

const CURRENCIES = [
  { value: "₫", label: "VND (Vietnamese Dong)" },
  { value: "$", label: "USD (US Dollar)" },
  { value: "AU$", label: "AUD (Australian Dollar)" },
  { value: "€", label: "EUR (Euro)" },
  { value: "¥", label: "JPY (Japanese Yen)" },
  { value: "k", label: "k (Thousands)" },
];

export default function SplitBillApp() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [savedVersions, setSavedVersions] = useState<Snapshot[]>([]);
  const [editingIndex, setEditingIndex] = useState<number>(-1);
  const [currencySymbol, setCurrencySymbol] = useState<string>("₫");
  const [hasCalculated, setHasCalculated] = useState<boolean>(false);
  const [selectedVersion, setSelectedVersion] = useState<string>("-1");

  const [showResults, setShowResults] = useState<boolean>(false);
  const [resultData, setResultData] = useState<{
    total: number;
    average: number;
    count: number;
    transfers: Transfer[];
  } | null>(null);

  const [alertConfig, setAlertConfig] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    showCancel?: boolean;
  }>({
    open: false,
    title: "",
    description: "",
    onConfirm: () => {},
    showCancel: true,
  });

  const [saveButtonText, setSaveButtonText] = useState<string>("Save Version");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // React Hook Form for participant
  const participantForm = useForm<ParticipantFormData>({
    defaultValues: {
      payerName: "",
      amount: "",
    },
  });

  // React Hook Form for group name
  const groupForm = useForm<GroupFormData>({
    defaultValues: {
      groupName: "",
    },
  });

  const formatMoney = (value: number): string => {
    let formatted: string;
    if (
      currencySymbol === "₫" ||
      currencySymbol === "¥" ||
      currencySymbol === "k"
    ) {
      formatted = Math.round(value).toLocaleString("vi-VN");
    } else {
      formatted = value.toFixed(2);
    }

    if (currencySymbol === "₫" || currencySymbol === "k") {
      return `${formatted}${currencySymbol}`;
    }
    return `${currencySymbol}${formatted}`;
  };

  const normalizeName = (s: string): string => {
    const trimmed = s.trim();
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  };

  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const showAlert = (
    title: string,
    description: string,
    onConfirm: () => void,
    showCancel = true,
  ) => {
    setAlertConfig({ open: true, title, description, onConfirm, showCancel });
  };

  const addOrUpdateTransaction = async (data: ParticipantFormData) => {
    if (!data.payerName.trim()) {
      showAlert("Notice", "Please enter participant name.", () => {}, false);
      return;
    }

    let parsedAmount = parseFloat(data.amount);
    if (isNaN(parsedAmount) || parsedAmount < 0) parsedAmount = 0;

    const name = normalizeName(data.payerName);

    let imageData: string | null = null;
    if (fileInputRef.current?.files && fileInputRef.current.files[0]) {
      try {
        imageData = await readFileAsDataURL(fileInputRef.current.files[0]);
      } catch (e) {
        console.error("Error reading image", e);
      }
    }

    if (editingIndex === -1) {
      const transaction: Transaction = {
        id: Date.now(),
        name: name,
        amount: parsedAmount,
        image: imageData,
      };
      setTransactions([...transactions, transaction]);
    } else {
      if (!imageData) {
        imageData = transactions[editingIndex].image;
      }
      const updated = [...transactions];
      updated[editingIndex] = {
        ...updated[editingIndex],
        name: name,
        amount: parsedAmount,
        image: imageData,
      };
      setTransactions(updated);
      setEditingIndex(-1);
    }

    participantForm.reset();
    if (fileInputRef.current) fileInputRef.current.value = "";
    setShowResults(false);
    setHasCalculated(false);
  };

  const startEdit = (index: number) => {
    const t = transactions[index];
    setEditingIndex(index);
    participantForm.setValue("payerName", t.name);
    participantForm.setValue("amount", t.amount.toString());
    if (fileInputRef.current) fileInputRef.current.value = "";
    setShowResults(false);
    setHasCalculated(false);
  };

  const cancelEdit = () => {
    setEditingIndex(-1);
    participantForm.reset();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeTransaction = (index: number) => {
    if (editingIndex !== -1) return;
    showAlert("Confirm", "Delete this item?", () => {
      const updated = [...transactions];
      updated.splice(index, 1);
      setTransactions(updated);
      setShowResults(false);
      setHasCalculated(false);
    });
  };

  const calculateSplit = () => {
    if (transactions.length === 0) return;
    if (editingIndex !== -1) {
      showAlert(
        "Notice",
        "Please save or cancel editing before calculating.",
        () => {},
        false,
      );
      return;
    }

    const total = transactions.reduce((sum, t) => sum + t.amount, 0);
    const paidByPerson: Record<string, number> = {};

    transactions.forEach((t) => {
      if (!paidByPerson[t.name]) paidByPerson[t.name] = 0;
      paidByPerson[t.name] += t.amount;
    });

    const people = Object.keys(paidByPerson);
    if (people.length === 0) return;

    const average = total / people.length;

    const debts: { name: string; amount: number }[] = [];
    const credits: { name: string; amount: number }[] = [];

    people.forEach((p) => {
      const paid = paidByPerson[p];
      const balance = paid - average;

      if (Math.abs(balance) < 0.01) return;

      if (balance > 0) {
        credits.push({ name: p, amount: balance });
      } else {
        debts.push({ name: p, amount: -balance });
      }
    });

    debts.sort((a, b) => b.amount - a.amount);
    credits.sort((a, b) => b.amount - a.amount);

    const transfers: Transfer[] = [];
    let i = 0;
    let j = 0;

    while (i < debts.length && j < credits.length) {
      const debtor = debts[i];
      const creditor = credits[j];
      const transferAmount = Math.min(debtor.amount, creditor.amount);

      transfers.push({
        from: debtor.name,
        to: creditor.name,
        amount: transferAmount,
      });

      debtor.amount -= transferAmount;
      creditor.amount -= transferAmount;

      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }

    setResultData({ total, average, count: people.length, transfers });
    setShowResults(true);
    setHasCalculated(true);

    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const resetApp = () => {
    showAlert(
      "Confirm",
      "Reset current calculation? (Saved versions will remain)",
      () => {
        setTransactions([]);
        setEditingIndex(-1);
        setShowResults(false);
        groupForm.reset();
        participantForm.reset();
        setHasCalculated(false);
      },
    );
  };

  const generateDataString = (): string => {
    return JSON.stringify({
      t: transactions,
      g: groupForm.getValues("groupName").trim(),
      c: currencySymbol,
    });
  };

  const saveSnapshot = () => {
    if (transactions.length === 0) return;

    const currentDataStr = generateDataString();
    const grpName = groupForm.getValues("groupName").trim() || "Unnamed Group";
    const now = new Date();
    const timeString = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    if (savedVersions.length > 0) {
      const lastVersion = savedVersions[savedVersions.length - 1];
      const lastDataStr = JSON.stringify({
        t: lastVersion.data.transactions,
        g: lastVersion.data.groupName.trim(),
        c: lastVersion.data.currencySymbol,
      });

      if (currentDataStr === lastDataStr) {
        showAlert(
          "Duplicate",
          "Current version is identical to the last saved one. Do you want to OVERWRITE it (update timestamp)?",
          () => {
            const updated = [...savedVersions];
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              id: Date.now(),
              label: `[${timeString}] ${grpName} (${transactions.length} items)`,
            };
            setSavedVersions(updated);
            flashSaveButton("Updated!");
          },
        );
        return;
      }
    }

    const snapshot: Snapshot = {
      id: Date.now(),
      label: `[${timeString}] ${grpName} (${transactions.length} items)`,
      data: {
        transactions: JSON.parse(JSON.stringify(transactions)),
        groupName: groupForm.getValues("groupName"),
        currencySymbol: currencySymbol,
      },
    };

    setSavedVersions([...savedVersions, snapshot]);
    flashSaveButton("Saved!");
  };

  const flashSaveButton = (text: string) => {
    setSaveButtonText(text);
    setTimeout(() => setSaveButtonText("Save Version"), 2000);
  };

  const loadSnapshot = (indexStr: string) => {
    const index = parseInt(indexStr);
    if (index === -1) return;

    showAlert(
      "Important Warning",
      "Your current data will be COMPLETELY LOST if you haven't saved it. Are you sure you want to restore this version?",
      () => {
        const snapshot = savedVersions[index];
        setTransactions(JSON.parse(JSON.stringify(snapshot.data.transactions)));
        setCurrencySymbol(snapshot.data.currencySymbol);
        groupForm.setValue("groupName", snapshot.data.groupName || "");
        setEditingIndex(-1);
        participantForm.reset();
        setShowResults(false);
        setHasCalculated(false);
        setSelectedVersion("-1");
      },
    );
    setSelectedVersion("-1");
  };

  const isCurrencyLocked = transactions.length > 0;

  return (
    <div className='min-h-screen bg-muted/40 p-4 md:p-6'>
      <Card className='mx-auto max-w-xl'>
        <CardHeader className='text-center'>
          <Input
            type='text'
            placeholder='Enter group name...'
            {...groupForm.register("groupName")}
            className='border-0 border-b-2 border-transparent bg-transparent text-center text-2xl font-bold placeholder:italic placeholder:text-muted-foreground/50 focus:border-b-primary focus-visible:ring-0'
          />
        </CardHeader>

        <CardContent className='flex flex-col gap-6'>
          {/* Currency Select */}
          <div className='flex flex-col gap-2'>
            <Label>Currency:</Label>
            <Select
              value={currencySymbol}
              onValueChange={(value) => {
                if (!isCurrencyLocked) {
                  setCurrencySymbol(value);
                } else {
                  showAlert(
                    "Notice",
                    "Please reset the page to change currency!",
                    () => {},
                    false,
                  );
                }
              }}
              disabled={isCurrencyLocked}
            >
              <SelectTrigger className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Form inputs */}
          <form
            onSubmit={participantForm.handleSubmit(addOrUpdateTransaction)}
            className='flex flex-col gap-4'
          >
            <div className='flex flex-col gap-2'>
              <Label htmlFor='payerName'>Participant Name:</Label>
              <Input
                id='payerName'
                type='text'
                placeholder='e.g., John, Jane...'
                {...participantForm.register("payerName")}
              />
            </div>

            <div className='flex flex-col gap-2'>
              <Label htmlFor='amount'>
                Amount Paid (Enter 0 if nothing paid):
              </Label>
              <Input
                id='amount'
                type='number'
                placeholder='0'
                min={0}
                {...participantForm.register("amount")}
              />
            </div>

            <div className='flex flex-col gap-2'>
              <Label htmlFor='billImage'>Receipt Image (Optional):</Label>
              <Input
                id='billImage'
                type='file'
                accept='image/*'
                ref={fileInputRef}
              />
              {editingIndex !== -1 && (
                <p className='text-sm text-muted-foreground'>
                  (Leave empty to keep current image)
                </p>
              )}
            </div>

            <div className='flex gap-2'>
              <Button
                type='submit'
                className={`flex-1 ${editingIndex !== -1 ? "bg-accent text-accent-foreground hover:bg-accent/90" : ""}`}
              >
                {editingIndex === -1
                  ? "+ Add Participant / Expense"
                  : "Save Changes"}
              </Button>
              {editingIndex !== -1 && (
                <Button type='button' variant='secondary' onClick={cancelEdit}>
                  Cancel
                </Button>
              )}
            </div>
          </form>

          {/* Transaction List */}
          <div className='flex flex-col gap-2 border-t pt-4'>
            {transactions.length === 0 ? (
              <p className='text-center italic text-muted-foreground'>
                List is empty.
              </p>
            ) : (
              transactions.map((t, index) => (
                <div
                  key={t.id}
                  className={`flex flex-col gap-2 rounded-lg border p-4 transition-colors ${
                    index === editingIndex
                      ? "border-l-4 border-l-primary bg-primary/10"
                      : ""
                  }`}
                >
                  <div className='flex items-center justify-between'>
                    <div className='flex flex-col gap-1'>
                      <span className='font-semibold'>{t.name}</span>
                      {t.amount > 0 ? (
                        <span className='text-sm'>
                          paid{" "}
                          <span className='font-bold text-primary'>
                            {formatMoney(t.amount)}
                          </span>
                        </span>
                      ) : (
                        <span className='text-sm italic text-muted-foreground'>
                          Participating (No payment yet)
                        </span>
                      )}
                    </div>
                    <div className='flex gap-1'>
                      <Button
                        variant='ghost'
                        size='sm'
                        onClick={() => startEdit(index)}
                        disabled={editingIndex !== -1 && editingIndex !== index}
                      >
                        <Pencil className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='ghost'
                        size='sm'
                        onClick={() => removeTransaction(index)}
                        disabled={editingIndex !== -1}
                        className='hover:text-destructive'
                      >
                        <Trash2 className='h-4 w-4' />
                      </Button>
                    </div>
                  </div>
                  {t.image && (
                    <img
                      src={t.image || "/placeholder.svg"}
                      alt='Receipt'
                      className='max-h-60 w-full rounded border object-contain'
                    />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Action Buttons */}
          <div className='flex flex-col gap-2'>
            <Button onClick={calculateSplit} className='w-full'>
              Calculate Split
            </Button>
            <Button
              variant='outline'
              onClick={resetApp}
              className='w-full bg-transparent'
            >
              Reset Current (Clear)
            </Button>
          </div>

          {/* Results Section */}
          {showResults && resultData && (
            <div
              ref={resultRef}
              className='rounded-lg border border-primary/30 bg-primary/5 p-6'
            >
              <h3 className='mb-4 border-b border-primary/20 pb-2 text-lg font-semibold'>
                Split Results
              </h3>

              <div className='mb-4 grid grid-cols-2 gap-4'>
                <div className='flex flex-col'>
                  <span className='text-sm text-muted-foreground'>
                    Total Expense
                  </span>
                  <span className='text-xl font-bold text-primary'>
                    {formatMoney(resultData.total)}
                  </span>
                </div>
                <div className='flex flex-col'>
                  <span className='text-sm text-muted-foreground'>
                    Total Members
                  </span>
                  <span className='text-xl font-bold text-primary'>
                    {resultData.count}
                  </span>
                </div>
                <div className='col-span-2 border-t border-primary/20 pt-2'>
                  <span className='text-sm text-muted-foreground'>
                    Each Person Owes
                  </span>
                  <p className='text-xl font-bold text-primary'>
                    {formatMoney(resultData.average)}
                  </p>
                </div>
              </div>

              <div className='flex flex-col gap-2'>
                {resultData.transfers.length === 0 ? (
                  <div className='rounded border-l-4 border-l-primary bg-background p-4'>
                    Excellent! Everyone has paid equally.
                  </div>
                ) : (
                  resultData.transfers.map((t, idx) => (
                    <div
                      key={idx}
                      className='flex flex-wrap items-center justify-between gap-2 rounded border-l-4 border-l-primary bg-background p-4'
                    >
                      <div className='flex items-center gap-2'>
                        <span className='font-semibold'>{t.from}</span>
                        <ArrowRight className='h-4 w-4 text-muted-foreground' />
                        <span className='font-semibold'>{t.to}</span>
                      </div>
                      <span className='font-bold text-primary'>
                        {formatMoney(t.amount)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* History Section */}
          <div className='rounded-lg bg-muted/50 p-4'>
            <Label className='mb-2 block'>Save & Restore Versions:</Label>
            <div className='flex flex-col gap-2 sm:flex-row'>
              <Button
                onClick={saveSnapshot}
                disabled={!hasCalculated || transactions.length === 0}
                variant='secondary'
                className='disabled:opacity-50'
              >
                <Save className='mr-2 h-4 w-4' />
                {saveButtonText}
              </Button>
              <Select value={selectedVersion} onValueChange={loadSnapshot}>
                <SelectTrigger className='flex-1'>
                  <SelectValue placeholder='-- Select saved version to restore --' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='-1'>
                    -- Select saved version to restore --
                  </SelectItem>
                  {[...savedVersions].reverse().map((ver, idx) => (
                    <SelectItem
                      key={ver.id}
                      value={(savedVersions.length - 1 - idx).toString()}
                    >
                      {ver.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className='mt-2 text-xs text-muted-foreground'>
              * Can only save after calculation is done.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Alert Dialog */}
      <AlertDialog
        open={alertConfig.open}
        onOpenChange={(open) => setAlertConfig((prev) => ({ ...prev, open }))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{alertConfig.title}</AlertDialogTitle>
            <AlertDialogDescription>
              {alertConfig.description}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            {alertConfig.showCancel && (
              <AlertDialogCancel>Cancel</AlertDialogCancel>
            )}
            <AlertDialogAction
              onClick={() => {
                alertConfig.onConfirm();
                setAlertConfig((prev) => ({ ...prev, open: false }));
              }}
            >
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
