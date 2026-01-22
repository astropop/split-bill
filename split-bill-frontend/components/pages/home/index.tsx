"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Currency, Transaction, Snapshot, TransferStep } from "@/lib/type";
import { cn, readFileAsDataURL } from "@/lib/utils";
import { useRef } from "react";
import { tr } from "zod/v4/locales";
import { ContainerWrapper, PageWrapper } from "@/components/containerWrapper";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const formSchema = z.object({
  title: z
    .string()
    .min(5, "Bug title must be at least 5 characters.")
    .max(32, "Bug title must be at most 32 characters."),
  description: z
    .string()
    .min(20, "Description must be at least 20 characters.")
    .max(100, "Description must be at most 100 characters."),
});

export function SplitBillForm() {
  return (
    <PageWrapper>
      <SplitBillContainer />
    </PageWrapper>
  );
}

function SplitBillContainer() {
  /* States */
  const [groupName, setGroupName] = React.useState("");
  const [currency, setCurrency] = React.useState<Currency>("₫");
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [snapshots, setSnapshots] = React.useState<Snapshot[]>([]);

  // Form
  const [payerName, setPayerName] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [editingId, setEditingId] = React.useState<number | null>(null);

  // Calculation
  const [results, setResults] = React.useState<{
    total: number;
    average: number;
    count: number;
    transfers: TransferStep[];
  } | null>(null);

  // Modal
  const [restoreModal, setRestoreModal] = React.useState<{
    isOpen: boolean;
    index: number;
  } | null>(null);
  const [overwriteModal, setOverwriteModal] = React.useState<{
    isOpen: boolean;
  } | null>(null);

  /* Refs*/
  const fileInputRef = useRef<HTMLInputElement>(null);

  /* Functions*/
  // Add/update
  const handleAddOrUpdate = async () => {
    if (!payerName.trim()) {
      toast("You submitted the following values:", {
        description: "Please enter a payer name.",
        position: "bottom-right",
        classNames: {
          content: "flex flex-col gap-2",
        },
        style: {
          "--border-radius": "calc(var(--radius)  + 4px)",
        } as React.CSSProperties,
      });
      return;
    }

    const valAmount = parseFloat(amount);
    const finalAmount = isNaN(valAmount) || valAmount < 0 ? 0 : valAmount;
    const finalName = payerName;

    let base64Image: string | null = null;
    if (imageFile) {
      try {
        base64Image = await readFileAsDataURL(imageFile);
      } catch (e) {
        console.error("Image error", e);
      }
    }

    if (editingId !== null) {
      // Update
      setTransactions((prev) =>
        prev.map((t) => {
          if (t.id === editingId) {
            return {
              ...t,
              name: finalName,
              amount: finalAmount,
              image: base64Image || t.image, // Keep old image if no new one
            };
          }
          return t;
        }),
      );
      setEditingId(null);
    } else {
      // Add
      const newTransaction: Transaction = {
        id: Date.now(),
        name: finalName,
        amount: finalAmount,
        image: base64Image,
      };
      setTransactions([...transactions, newTransaction]);
    }

    resetForm();
    setResults(null); // Clear results on data change
  };

  const resetForm = () => {
    setPayerName("");
    setAmount("");
    setImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleEdit = (t: Transaction) => {
    setEditingId(t.id);
    setPayerName(t.name);
    setAmount(t.amount.toString());
    setResults(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    resetForm();
  };

  const handleDelete = (id: number) => {
    if (window.confirm("Bạn có chắc muốn xóa mục này?")) {
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      setResults(null);
    }
  };

  // calculate
  const handleCalculate = () => {
    if (transactions.length === 0) return;

    // 1. Group by person
    const paidByPerson: Record<string, number> = {};
    transactions.forEach((t) => {
      paidByPerson[t.name] = (paidByPerson[t.name] || 0) + t.amount;
    });

    const people = Object.keys(paidByPerson);
    const total = transactions.reduce((sum, t) => sum + t.amount, 0);
    const average = total / people.length;

    // 2. Determine Debts/Credits
    let debts: { name: string; amount: number }[] = [];
    let credits: { name: string; amount: number }[] = [];

    people.forEach((p) => {
      const balance = paidByPerson[p] - average;
      if (Math.abs(balance) < 0.01) return;

      if (balance > 0) credits.push({ name: p, amount: balance });
      else debts.push({ name: p, amount: -balance });
    });

    // 3. Greedy Match
    debts.sort((a, b) => b.amount - a.amount);
    credits.sort((a, b) => b.amount - a.amount);

    const transfers: TransferStep[] = [];
    let i = 0,
      j = 0;

    while (i < debts.length && j < credits.length) {
      const debtor = debts[i];
      const creditor = credits[j];
      const amountToTransfer = Math.min(debtor.amount, creditor.amount);

      transfers.push({
        from: debtor.name,
        to: creditor.name,
        amount: amountToTransfer,
      });

      debtor.amount -= amountToTransfer;
      creditor.amount -= amountToTransfer;

      if (debtor.amount < 0.01) i++;
      if (creditor.amount < 0.01) j++;
    }

    setResults({
      total,
      average,
      count: people.length,
      transfers,
    });
  };

  // saving versions
  const getCurrentStateString = () =>
    JSON.stringify({
      transactions,
      groupName: groupName.trim(),
      currency,
    });

  const handleSaveSnapshot = () => {
    // no transactiopns
    if (transactions.length == 0) return;

    const currentStateStr = getCurrentStateString();

    // check duplicate
    if (snapshots.length > 0) {
      const lastSnap = snapshots[snapshots.length - 1];
      const lastSnapStr = JSON.stringify(lastSnap.data);

      if (currentStateStr === lastSnapStr) {
        setOverwriteModal({ isOpen: true }); // show modal
        return;
      }
    }
  };

  const performSave = (overwriteIndex: number = -1) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const label = `[${timeStr}] ${groupName || "Nhóm chưa đặt tên"} (${transactions.length} mục)`;

    const newSnapshot: Snapshot = {
      id: Date.now(),
      label,
      data: {
        transactions: JSON.parse(JSON.stringify(transactions)),
        groupName,
        currency,
      },
    };

    if (overwriteIndex !== -1) {
      // Overwrite logic
      const newSnaps = [...snapshots];
      newSnaps[overwriteIndex] = newSnapshot;
      setSnapshots(newSnaps);
    } else {
      // Add new
      setSnapshots([...snapshots, newSnapshot]);
    }
    setOverwriteModal(null);
  };

  const handleRequestRestore = (indexStr: string) => {
    const idx = parseInt(indexStr);
    if (idx === -1) return;
    setRestoreModal({ isOpen: true, index: idx });
  };

  const performRestore = () => {
    if (restoreModal) {
      // Reverse index logic because we display newest first?
      // Actually my implementation of select is direct index. Let's assume passed index is correct from the reversed map.
      // Wait, let's fix the select mapping logic below to be safer.
      const snapshot = snapshots[restoreModal.index];

      setTransactions(snapshot.data.transactions);
      setGroupName(snapshot.data.groupName);
      setCurrency(snapshot.data.currency as Currency);
      setResults(null);
      setEditingId(null);
      setRestoreModal(null);
    }
  };

  const handleReset = () => {
    if (window.confirm("Làm mới bảng tính hiện tại? (Các bản lưu vẫn còn)")) {
      setTransactions([]);
      setResults(null);
      setGroupName("");
      setEditingId(null);
    }
  };

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
    },
  });

  function onSubmit(data: z.infer<typeof formSchema>) {
    toast("You submitted the following values:", {
      description: (
        <pre className='bg-code text-code-foreground mt-2 w-[320px] overflow-x-auto rounded-md p-4'>
          <code>{JSON.stringify(data, null, 2)}</code>
        </pre>
      ),
      position: "bottom-right",
      classNames: {
        content: "flex flex-col gap-2",
      },
      style: {
        "--border-radius": "calc(var(--radius)  + 4px)",
      } as React.CSSProperties,
    });
  }

  return (
    <ContainerWrapper>
      <div className={cn("flex flex-col gap-6")}>
        <form
          id='frm-split-bill'
          onSubmit={form.handleSubmit(onSubmit)}
          className='w-full max-w-sm'
        >
          <FieldGroup>
            <div className='flex flex-col items-center gap-2 text-center'>
              <h1 className='text-xl font-bold'>Create a bill</h1>

              <FieldDescription>
                Create a bill for splitting money among friends
              </FieldDescription>
            </div>
            <Field>
              <FieldLabel></FieldLabel>
              <Input
                id='groupName'
                type='text'
                placeholder='Insert a group name'
                required
              />
            </Field>

            <Field>
              <FieldLabel>Currency</FieldLabel>
              <Select>
                <SelectTrigger className='w-full max-w-48'>
                  <SelectValue placeholder='Select a currency' />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Currency</SelectLabel>
                    <SelectItem value='₫'>VND</SelectItem>
                    <SelectItem value='$'>USD</SelectItem>
                    <SelectItem value='AU$'>AUD</SelectItem>
                    <SelectItem value='€'>EUR</SelectItem>
                    <SelectItem value='¥'>JPY</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel>User name</FieldLabel>
              <Input
                id='payer'
                type='text'
                placeholder='Insert a payer name, eg: John Doe, Jane,...'
                required
              />
            </Field>

            <Field>
              <FieldLabel>Amount</FieldLabel>
              <Input
                id='amount'
                type='number'
                min={0}
                placeholder='Insert an amount'
                required
              />
            </Field>
          </FieldGroup>
        </form>
      </div>

      {/* <Card className='w-full sm:max-w-md'>
        <CardHeader>
          <CardTitle>Bug Report bbb</CardTitle>
          <CardDescription>
            Help us improve by reporting bugs you encounter.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form id='form-rhf-demo' onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <Controller
                name='title'
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor='form-rhf-demo-title'>
                      Bug Title
                    </FieldLabel>
                    <Input
                      {...field}
                      id='form-rhf-demo-title'
                      aria-invalid={fieldState.invalid}
                      placeholder='Login button not working on mobile'
                      autoComplete='off'
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                name='description'
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor='form-rhf-demo-description'>
                      Description
                    </FieldLabel>
                    <InputGroup>
                      <InputGroupTextarea
                        {...field}
                        id='form-rhf-demo-description'
                        placeholder="I'm having an issue with the login button on mobile."
                        rows={6}
                        className='min-h-24 resize-none'
                        aria-invalid={fieldState.invalid}
                      />
                      <InputGroupAddon align='block-end'>
                        <InputGroupText className='tabular-nums'>
                          {field.value.length}/100 characters
                        </InputGroupText>
                      </InputGroupAddon>
                    </InputGroup>
                    <FieldDescription>
                      Include steps to reproduce, expected behavior, and what
                      actually happened.
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
            </FieldGroup>
          </form>
        </CardContent>
        <CardFooter>
          <Field orientation='horizontal'>
            <Button
              type='button'
              variant='outline'
              onClick={() => form.reset()}
            >
              Reset
            </Button>
            <Button type='submit' form='form-rhf-demo'>
              Submit
            </Button>
          </Field>
        </CardFooter>
      </Card> */}
    </ContainerWrapper>
  );
}
