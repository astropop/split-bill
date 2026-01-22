"use server";
import { SplitBillForm } from "@/components/pages/home";
import { Metadata } from "next";

export default async function Page() {
  return <SplitBillForm />;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Create a Bill`,
  };
}
