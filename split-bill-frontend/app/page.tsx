"use server";
import { ComponentExample } from "@/components/component-example";
import { BugReportForm } from "@/components/pages/home";
import { Metadata } from "next";

export default async function Page() {
  return <BugReportForm />;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: `Create a Bill`,
  };
}
